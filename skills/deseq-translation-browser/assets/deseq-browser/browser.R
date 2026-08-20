file_arg <- grep("^--file=", commandArgs(trailingOnly = FALSE), value = TRUE)
default_template_dir <- if (length(file_arg)) {
  dirname(normalizePath(sub("^--file=", "", file_arg[1]), mustWork = TRUE))
} else {
  getwd()
}
BROWSER_TEMPLATE_DIR <- normalizePath(
  Sys.getenv("DESEQ_BROWSER_TEMPLATE_DIR", default_template_dir),
  mustWork = TRUE
)
BROWSER_ADAPTER_PATH <- normalizePath(
  Sys.getenv(
    "DESEQ_BROWSER_ADAPTER",
    file.path(BROWSER_TEMPLATE_DIR, "project_adapter.R")
  ),
  mustWork = TRUE
)
source(BROWSER_ADAPTER_PATH)

suppressPackageStartupMessages({
  library(data.table)
  library(AnnotationDbi)
  library(GO.db)
  library(htmltools)
  library(htmlwidgets)
  library(plotly)
})

validate_browser_adapter(browser_config)

BROWSER_VERSION <- browser_config$version
BROWSER_REGIONS <- browser_config$regions
BROWSER_GO_MIN_GENES <- browser_config$go_min_genes
BROWSER_PATHWAY_TOP_N <- browser_config$pathway_top_n
BROWSER_PATHWAY_DATABASES <- browser_config$pathway_databases
BROWSER_PATHWAY_KEYS <- c("analysis_id", "method", "database", "direction")
BROWSER_ASSETS <- file.path(BROWSER_TEMPLATE_DIR,
  c("deseq_browser.js", "deseq_browser.css"))
BROWSER_HIGHLIGHT_COLORS <- toupper(browser_config$highlight_colors)
PVAL <- browser_config$padj_threshold
L2FC <- browser_config$lfc_threshold

browser_path <- function(contrast) {
  browser_output_path(contrast)
}

browser_manifest_path <- function(experiment) {
  browser_manifest_file(experiment)
}

browser_result_paths <- function(contrast) {
  paths <- c(rna_mrna = result_path(contrast, "rna_mrna"))
  for (region in BROWSER_REGIONS) {
    paths[paste0("rfp_", region)] <- result_path(contrast, paste0("rfp_", region))
    paths[paste0("dte_", region)] <- result_path(contrast, paste0("dte_", region))
  }
  paths
}

INDEPENDENT_RESULT_COLUMNS <- c(
  "baseMean", "log2FoldChange", "lfcSE", "stat", "pvalue", "padj",
  "log2FoldChange_shrunk", "lfcSE_shrunk", "primary_hit",
  "padj_significant"
)

validate_browser_result <- function(dt, analysis_id) {
  required <- c("tx_id", "gene_id", "gene_symbol", "entrez_id")
  if (startsWith(analysis_id, "dte_")) {
    required <- c(
      required,
      paste0("rna.", INDEPENDENT_RESULT_COLUMNS),
      paste0("rfp.", INDEPENDENT_RESULT_COLUMNS),
      paste0("dte.", c(
        "baseMean", "log2FoldChange", "lfcSE", "stat", "pvalue", "padj",
        "priority_hit", "padj_significant", "large_effect", "tested",
        "not_tested_reason"
      )),
      "Regulation"
    )
  } else {
    required <- c(required, INDEPENDENT_RESULT_COLUMNS)
  }
  missing <- setdiff(required, names(dt))
  if (length(missing)) {
    stop(analysis_id, " result lacks: ", paste(missing, collapse = ", "))
  }
  if (!nrow(dt)) stop(analysis_id, " result is empty")
  if (anyNA(dt$tx_id) || any(!nzchar(dt$tx_id)) || anyDuplicated(dt$tx_id)) {
    stop(analysis_id, " result has invalid or duplicate tx_id")
  }
  if (startsWith(analysis_id, "dte_")) {
    tested <- as.logical(dt[["dte.tested"]])
    reason <- as.character(dt[["dte.not_tested_reason"]])
    if (anyNA(tested) || any(!tested & (is.na(reason) | !nzchar(reason)))) {
      stop(analysis_id, " result lacks an explicit not-tested reason")
    }
  }
  invisible(dt)
}


browser_signature <- function(contrast, pathway_input) {
  paths <- c(
    browser_result_paths(contrast),
    browser_dependency_paths(contrast),
    BROWSER_ADAPTER_PATH,
    file.path(BROWSER_TEMPLATE_DIR, "browser.R"),
    BROWSER_ASSETS
  )
  paths <- unique(paths[!is.na(paths) & nzchar(paths) & file.exists(paths)])
  paste(
    file_signature(paths),
    pathway_input$signature,
    paste(BROWSER_HIGHLIGHT_COLORS, collapse = ","),
    sep = "|"
  )
}

has_browser_marker <- function(path) {
  if (!file.exists(path) || file.info(path)$size <= 0) return(FALSE)
  n <- min(file.info(path)$size, 100000L)
  grepl(BROWSER_VERSION, readChar(path, n, useBytes = TRUE), fixed = TRUE)
}

valid_cached_browser <- function(path, signature, manifest) {
  if (!has_browser_marker(path) || !nrow(manifest)) return(FALSE)
  target_path <- path
  row <- manifest[manifest$path == target_path]
  nrow(row) == 1L && identical(row$input_signature, signature)
}

split_values <- function(x) {
  values <- trimws(unlist(strsplit(x, "; ", fixed = TRUE)))
  unique(values[!is.na(values) & nzchar(values)])
}

cap_annotation <- function(x) {
  vapply(x, cap_terms_for_hover, character(1))
}

make_go_index <- function(annotation) {
  go_long <- annotation[, .(go_id = split_values(GO)), by = tx_id]
  go_long <- unique(go_long[nzchar(go_id)])
  counts <- go_long[, .(count = uniqueN(tx_id)), by = go_id]
  counts <- counts[count >= BROWSER_GO_MIN_GENES]
  go_long <- go_long[go_id %in% counts$go_id]
  if (!nrow(counts)) {
    return(list(
      index = data.table(
        go_id = character(), label = character(), term = character(),
        ontology = character(), detail = character(), count = integer(),
        pinned = logical(), search = character()
      ),
      membership = go_long
    ))
  }

  godb <- get("GO.db", envir = asNamespace("GO.db"))
  lookup <- suppressMessages(as.data.table(AnnotationDbi::select(
    godb, keys = counts$go_id, columns = c("GOID", "TERM", "ONTOLOGY")
  )))
  setnames(lookup, c("go_id", "term", "ontology"))
  lookup <- unique(lookup[!is.na(term) & !is.na(ontology)])

  index <- merge(counts, lookup, by = "go_id", all.x = TRUE)
  panels <- browser_go_panels()
  if (nrow(panels)) {
    panels <- panels[, .(go_id, panel, category)]
    index <- merge(index, panels, by = "go_id", all.x = TRUE)
  } else {
    index[, `:=`(panel = NA_character_, category = NA_character_)]
  }
  if (index[is.na(term) | is.na(ontology), .N]) {
    stop("Common GO terms did not resolve in GO.db")
  }
  index[, `:=`(
    pinned = !is.na(panel),
    label = fifelse(!is.na(category), category, term),
    detail = paste(ontology, go_id, sep = " · "),
    search = tolower(paste(go_id, term, category))
  )]
  setorder(index, -pinned, -count, label)
  list(index = index, membership = go_long)
}

make_gene_dictionary <- function(species, tx_ids) {
  annotation <- read_annotation(species)[match(tx_ids, tx_id)]
  if (anyNA(annotation$tx_id)) stop("Browser result contains unannotated transcripts")

  groups <- read_gene_groups(species)[matched == TRUE & tx_id %in% tx_ids]
  group_by_tx <- groups[, .(
    curated = paste(sort(unique(group)), collapse = "|")
  ), by = tx_id]
  annotation <- merge(annotation, group_by_tx, by = "tx_id", all.x = TRUE,
                      sort = FALSE)
  annotation[is.na(curated), curated := ""]
  annotation <- annotation[match(tx_ids, tx_id)]

  go <- make_go_index(annotation)
  go_by_tx <- go$membership[, .(
    go_ids = paste(sort(unique(go_id)), collapse = "|")
  ), by = tx_id]
  annotation <- merge(annotation, go_by_tx, by = "tx_id", all.x = TRUE,
                      sort = FALSE)
  annotation[is.na(go_ids), go_ids := ""]
  annotation <- annotation[match(tx_ids, tx_id)]

  if (!"feature_type" %in% names(annotation)) {
    annotation[, feature_type := "Host"]
  }
  genes <- list(
    tx_id = annotation$tx_id,
    gene_id = annotation$gene_id,
    symbol = annotation$gene_symbol,
    description = annotation$gene_description,
    biotype = annotation$biotype,
    feature_type = annotation$feature_type,
    go_bp = cap_annotation(annotation$GO_BP_terms),
    go_cc = cap_annotation(annotation$GO_CC_terms),
    go_mf = cap_annotation(annotation$GO_MF_terms),
    kegg = cap_annotation(annotation$KEGG_pathways),
    curated = annotation$curated,
    go_ids = annotation$go_ids
  )
  list(genes = genes, go_index = go$index, groups = groups)
}

stat_payload <- function(dt, gene_index, prefix = "", ratio = FALSE) {
  column <- function(name) dt[[paste0(prefix, name)]]
  n <- nrow(dt)
  not_tested_reason <- if (ratio) {
    value <- as.character(column("not_tested_reason"))
    value[is.na(value)] <- ""
    value
  } else {
    rep("", n)
  }
  list(
    i = unname(gene_index[dt$tx_id]),
    base_mean = column("baseMean"),
    lfc = column("log2FoldChange"),
    lfc_se = column("lfcSE"),
    stat = column("stat"),
    pvalue = column("pvalue"),
    padj = column("padj"),
    shrunk_lfc = if (ratio) rep(NA_real_, n) else column("log2FoldChange_shrunk"),
    shrunk_se = if (ratio) rep(NA_real_, n) else column("lfcSE_shrunk"),
    hit = if (ratio) column("priority_hit") else column("primary_hit"),
    significant = column("padj_significant"),
    large_effect = if (ratio) column("large_effect") else column("primary_hit"),
    tested = if (ratio) column("tested") else rep(TRUE, n),
    not_tested_reason = not_tested_reason
  )
}

make_dte_payload <- function(dt, gene_index) {
  list(
    i = unname(gene_index[dt$tx_id]),
    rna = stat_payload(dt, gene_index, "rna."),
    rfp = stat_payload(dt, gene_index, "rfp."),
    dte = stat_payload(dt, gene_index, "dte.", ratio = TRUE),
    regulation = dt$Regulation
  )
}

column_payload <- function(dt, columns) {
  setNames(lapply(columns, function(column) dt[[column]]), columns)
}

make_options <- function(go_index, groups) {
  curated <- groups[, .(count = uniqueN(tx_id)), by = group]
  curated[, `:=`(
    label = gsub("_", " ", group, fixed = TRUE),
    color = unname(GENE_GROUP_COLORS[group])
  )]
  setorder(curated, group)

  regulation <- data.table(
    group = names(DTE_REGULATION_COLORS),
    label = gsub("-", " ", names(DTE_REGULATION_COLORS), fixed = TRUE),
    color = unname(DTE_REGULATION_COLORS)
  )
  list(
    curated = column_payload(curated, c("group", "label", "count", "color")),
    regulation = column_payload(regulation, c("group", "label", "color")),
    go = column_payload(go_index,
      c("go_id", "label", "term", "ontology", "detail", "count", "pinned",
        "search"))
  )
}

empty_pathway_terms <- function() {
  out <- data.table(
    pathway_key = character(), analysis_id = character(), pathway_id = character(),
    label = character(), method = character(), database = character(),
    panel = character(), direction = character(), padj = numeric(),
    score = numeric(), member_indices = vector("list", 0L),
    member_total = integer(), member_mapped = integer()
  )
  setnames(out, "pathway_key", "key")
  out
}

split_pathway_members <- function(x) {
  x <- trimws(unlist(strsplit(as.character(x), "/", fixed = TRUE)))
  unique(x[!is.na(x) & nzchar(x)])
}

shortlist_pathways <- function(dt, branch) {
  required <- c("ID", "Description", "p.adjust", "direction")
  member_column <- if (branch$method == "gsea") "core_enrichment" else "geneID"
  score_column <- if (branch$method == "gsea") "NES" else "Count"
  missing <- setdiff(c(required, member_column, score_column), names(dt))
  if (length(missing)) stop("Missing pathway columns: ", paste(missing, collapse = ", "))

  dt <- dt[is.finite(p.adjust) & p.adjust < PVAL]
  if (!nrow(dt)) return(data.table())
  dt[, panel := "all"]
  if (branch$database == "go" && "ontology" %in% names(dt)) {
    dt[, panel := fifelse(is.na(ontology), "all", ontology)]
  }
  if (branch$database == "msigdb" && "category" %in% names(dt)) {
    dt[, panel := fifelse(is.na(category), "all", category)]
  }
  dt[, score := as.numeric(get(score_column))]
  dt[, rank_score := -abs(score)]
  if (branch$method == "ora") dt[, rank_score := -score]
  setorder(dt, panel, direction, p.adjust, rank_score, Description, ID)
  dt <- dt[, head(.SD, BROWSER_PATHWAY_TOP_N), by = .(panel, direction)]
  labels <- as.character(dt$Description)
  if (branch$database == "msigdb") {
    labels <- gsub("_", " ", labels, fixed = TRUE)
  }
  dt[, `:=`(
    pathway_id = as.character(ID),
    label = labels,
    member_value = as.character(get(member_column))
  )]
  dt
}

pathway_member_lookup <- function(result, tokens, method, database, species) {
  lookup <- result[, .(tx_id, gene_id, gene_symbol, entrez_id)]
  lookup[, entrez_id := sub(";.*$", "", as.character(entrez_id))]
  if (database == "kegg") {
    return(unique(lookup[entrez_id %in% tokens, .(token = entrez_id, tx_id)]))
  }
  if (method == "ora" && database == "go") {
    direct <- lookup[gene_symbol %in% tokens, .(token = gene_symbol, tx_id)]
    orgdb <- get_species_orgdb(species)
    mapped <- suppressMessages(AnnotationDbi::mapIds(
      orgdb,
      keys = tokens,
      keytype = "SYMBOL",
      column = "ENSEMBL",
      multiVals = "list"
    ))
    aliases <- rbindlist(Map(function(token, ids) {
      ids <- as.character(ids)
      ids <- ids[!is.na(ids) & nzchar(ids)]
      if (!length(ids)) {
        return(data.table(token = character(), gene_id = character()))
      }
      data.table(token = rep(token, length(ids)), gene_id = ids)
    }, names(mapped), as.list(mapped)), fill = TRUE)
    aliases <- merge(aliases, lookup[, .(gene_id, tx_id)], by = "gene_id")
    return(unique(rbindlist(list(
      direct, aliases[, .(token, tx_id)]
    ), fill = TRUE)))
  }
  unique(lookup[gene_id %in% tokens, .(token = gene_id, tx_id)])
}

map_pathway_members <- function(dt, result, branch, gene_index, species) {
  if (!nrow(dt)) return(empty_pathway_terms())
  token_list <- lapply(dt$member_value, split_pathway_members)
  lookup <- pathway_member_lookup(
    result, unique(unlist(token_list)), branch$method, branch$database, species
  )
  lookup[, i := unname(gene_index[tx_id])]
  lookup <- lookup[!is.na(i)]
  members <- lapply(token_list, function(tokens) {
    sort(unique(as.integer(lookup[token %in% tokens, i])))
  })
  dt[, `:=`(
    analysis_id = branch$analysis_id,
    method = branch$method,
    database = branch$database,
    padj = as.numeric(p.adjust),
    member_indices = members,
    member_total = lengths(token_list),
    member_mapped = lengths(members)
  )]
  dt <- dt[member_mapped > 0L]
  dt[, key := paste(
    analysis_id, method, database, direction, panel, pathway_id,
    sep = "|"
  )]
  dt[, .(
    key, analysis_id, pathway_id, label, method, database, panel,
    direction, padj, score, member_indices, member_total, member_mapped
  )]
}

make_pathway_payload <- function(pathway_input, results, gene_index, species) {
  result_names <- c(
    "rna_mrna", paste0("rfp_", BROWSER_REGIONS),
    paste0("dte_", BROWSER_REGIONS)
  )
  if (!identical(sort(names(results)), sort(result_names))) {
    stop("Browser pathway result names misalign")
  }
  results <- results[result_names]
  terms <- list()
  read_failures <- 0L
  for (i in seq_len(nrow(pathway_input$ready))) {
    branch <- pathway_input$ready[i]
    branch_terms <- tryCatch({
      shortlisted <- shortlist_pathways(fread(branch$path), branch)
      map_pathway_members(
        shortlisted, results[[branch$analysis_id]], branch, gene_index, species
      )
    }, error = function(e) {
      read_failures <<- read_failures + 1L
      message("Skipping pathway branch ", branch$analysis_id, "/",
              branch$method, "/", branch$database, "/", branch$direction,
              ": ", conditionMessage(e))
      NULL
    })
    if (!is.null(branch_terms) && nrow(branch_terms)) {
      terms[[length(terms) + 1L]] <- branch_terms
    }
  }
  terms <- if (length(terms)) {
    unique(rbindlist(terms), by = "key")
  } else {
    empty_pathway_terms()
  }
  setorder(terms, analysis_id, method, padj, key)
  if (nrow(terms)) {
    terms[, member_indices := lapply(member_indices, base::I)]
  }

  status <- pathway_input$status
  status$resolved <- status$resolved - read_failures
  status$failed <- status$failed + read_failures
  status$partial <- status$resolved < status$expected
  status$terms <- nrow(terms)
  list(
    status = status,
    terms = column_payload(terms, names(empty_pathway_terms()))
  )
}

validate_pathway_payload <- function(x, gene_count) {
  status <- x$status
  if (status$resolved + status$failed + status$missing != status$expected) {
    stop("Browser pathway status counts misalign")
  }
  lengths <- vapply(x$terms, length, integer(1))
  if (length(unique(lengths)) != 1L) stop("Browser pathway columns misalign")
  if (!length(x$terms$key)) return(TRUE)
  if (anyDuplicated(x$terms$key)) stop("Browser pathway keys are duplicated")
  if (any(!is.finite(x$terms$padj) | x$terms$padj < 0 |
          x$terms$padj >= PVAL)) {
    stop("Browser pathway adjusted p-values are invalid")
  }
  valid_indices <- vapply(x$terms$member_indices, function(i) {
    length(i) > 0L && all(i >= 0L & i < gene_count)
  }, logical(1))
  if (!all(valid_indices)) stop("Browser pathway gene index is invalid")
  terms <- as.data.table(x$terms)
  cap <- terms[, .N, by = .(analysis_id, method, database, panel, direction)]
  if (any(cap$N > BROWSER_PATHWAY_TOP_N)) stop("Browser pathway shortlist is invalid")
  TRUE
}

validate_stat_payload <- function(x, gene_count) {
  lengths <- vapply(x, length, integer(1))
  if (length(unique(lengths)) != 1L) stop("Browser statistic columns misalign")
  if (any(x$i < 0L | x$i >= gene_count)) stop("Browser gene index is invalid")
  TRUE
}

validate_payload <- function(payload) {
  gene_count <- length(payload$genes$tx_id)
  gene_lengths <- vapply(payload$genes, length, integer(1))
  if (!gene_count || length(unique(gene_lengths)) != 1L) {
    stop("Browser gene dictionary is invalid")
  }
  highlight_colors <- payload$colors$highlight
  valid_highlight_colors <- length(highlight_colors) > 0L
  valid_highlight_colors <- valid_highlight_colors && !anyNA(highlight_colors)
  valid_highlight_colors <- valid_highlight_colors && !anyDuplicated(highlight_colors)
  valid_highlight_colors <- valid_highlight_colors &&
    all(grepl("^#[0-9A-F]{6}$", highlight_colors))
  if (!valid_highlight_colors) {
    stop("Browser highlight palette is invalid")
  }
  validate_stat_payload(payload$rna, gene_count)
  regulation_levels <- payload$options$regulation$group
  for (region in BROWSER_REGIONS) {
    validate_stat_payload(payload$rfp[[region]], gene_count)
    dte <- payload$dte[[region]]
    validate_stat_payload(dte$rna, gene_count)
    validate_stat_payload(dte$rfp, gene_count)
    validate_stat_payload(dte$dte, gene_count)
    if (length(dte$regulation) != length(dte$i)) {
      stop("Browser DTE regulation column misaligns")
    }
    if (anyNA(dte$regulation) || any(!dte$regulation %in% regulation_levels)) {
      stop("Browser DTE regulation value is invalid")
    }
  }
  validate_pathway_payload(payload$pathways, gene_count)
  TRUE
}

make_browser_payload <- function(contrast, pathway_input) {
  paths <- browser_result_paths(contrast)
  missing <- paths[!file.exists(paths)]
  if (length(missing)) stop("Missing browser result(s): ", paste(missing, collapse = ", "))
  results <- setNames(lapply(names(paths), function(analysis_id) {
    dt <- fread(paths[[analysis_id]])
    validate_browser_result(dt, analysis_id)
    dt
  }), names(paths))
  tx_ids <- unique(unlist(lapply(results, function(x) x$tx_id)))
  species <- experiment_species(contrast$experiment)
  dictionary <- make_gene_dictionary(species, tx_ids)
  gene_index <- setNames(seq_along(tx_ids) - 1L, tx_ids)
  pathways <- make_pathway_payload(
    pathway_input, results, gene_index, species
  )

  rfp <- setNames(lapply(BROWSER_REGIONS, function(region) {
    stat_payload(results[[paste0("rfp_", region)]], gene_index)
  }), BROWSER_REGIONS)
  dte <- setNames(lapply(BROWSER_REGIONS, function(region) {
    make_dte_payload(results[[paste0("dte_", region)]], gene_index)
  }), BROWSER_REGIONS)

  payload <- list(
    version = BROWSER_VERSION,
    meta = list(
      experiment = contrast$experiment,
      stage = contrast$stage,
      contrast_group = contrast$contrast_group,
      contrast_id = contrast$contrast_id,
      effect_formula = contrast_formula(contrast),
      padj_threshold = PVAL,
      lfc_threshold = L2FC
    ),
    regions = BROWSER_REGIONS,
    genes = dictionary$genes,
    rna = stat_payload(results$rna_mrna, gene_index),
    rfp = rfp,
    dte = dte,
    pathways = pathways,
    options = make_options(dictionary$go_index, dictionary$groups),
    colors = list(
      nonsignificant = "#CBD5E1", down = "#648FFF", up = "#DC267F",
      go = "#785EF0", highlight = BROWSER_HIGHLIGHT_COLORS
    )
  )
  validate_payload(payload)
  payload
}

render_browser <- function(payload, path) {
  javascript <- paste(readLines(BROWSER_ASSETS[1], warn = FALSE), collapse = "\n")
  css <- paste(readLines(BROWSER_ASSETS[2], warn = FALSE), collapse = "\n")
  widget <- plotly::plot_ly(type = "scatter", mode = "markers")
  widget$x$browserData <- payload
  widget <- htmlwidgets::onRender(widget, javascript)
  widget <- htmlwidgets::prependContent(widget, tags$style(HTML(css)))
  dir.create(dirname(path), recursive = TRUE, showWarnings = FALSE)
  htmlwidgets::saveWidget(
    widget, path, selfcontained = TRUE,
    title = paste(payload$meta$contrast_id, BROWSER_VERSION, sep = " · ")
  )
  if (!has_browser_marker(path)) stop("Generated browser failed marker validation")
  # saveWidget inlines every dependency but leaves the staging directory behind;
  # the HTML does not reference it, so drop the stray copy of plotly/jquery.
  staging <- file.path(dirname(path),
                       paste0(tools::file_path_sans_ext(basename(path)),
                              "_files"))
  if (dir.exists(staging)) unlink(staging, recursive = TRUE)
  invisible(path)
}

run_browser <- function() {
  selected <- selected_contrasts()
  if (!nrow(selected)) stop("No enabled contrasts selected")
  manifest_rows <- list()

  for (i in seq_len(nrow(selected))) {
    contrast <- selected[i]
    path <- browser_path(contrast)
    pathway_input <- collect_pathway_inputs(contrast)
    signature <- browser_signature(contrast, pathway_input)
    manifest_path <- browser_manifest_path(contrast$experiment)
    old <- if (file.exists(manifest_path)) fread(manifest_path) else data.table()
    status <- "complete"
    if (!deseq_force() && valid_cached_browser(path, signature, old)) {
      message("Reusing browser ", contrast$contrast_group, "/", contrast$contrast_id)
      status <- "reused"
    } else {
      message("Rendering browser ", contrast$contrast_group, "/", contrast$contrast_id)
      render_browser(make_browser_payload(contrast, pathway_input), path)
    }
    manifest_rows[[length(manifest_rows) + 1L]] <- data.table(
      experiment = contrast$experiment,
      contrast_group = contrast$contrast_group,
      contrast_id = contrast$contrast_id,
      status = status,
      path = path,
      bytes = file.info(path)$size,
      input_signature = signature,
      version = BROWSER_VERSION
    )
  }

  manifest <- rbindlist(manifest_rows)
  for (experiment in unique(manifest$experiment)) {
    experiment_name <- experiment
    path <- browser_manifest_path(experiment)
    old <- if (file.exists(path)) fread(path) else data.table()
    current <- manifest[manifest$experiment == experiment_name]
    combined <- unique(rbindlist(list(old, current), fill = TRUE),
      by = c("contrast_group", "contrast_id"), fromLast = TRUE)
    write_manifest(combined, path)
  }
  print(manifest)
}

browser_pathway_manifest_path <- function(experiment) {
  pathway_manifest_path(experiment)
}

expected_pathway_branches <- function() {
  analysis_ids <- c(
    "rna_mrna",
    paste0("rfp_", BROWSER_REGIONS),
    paste0("dte_", BROWSER_REGIONS)
  )
  rbindlist(list(
    CJ(
      analysis_id = analysis_ids,
      method = "gsea",
      database = BROWSER_PATHWAY_DATABASES,
      direction = "ranked",
      unique = TRUE
    ),
    CJ(
      analysis_id = analysis_ids,
      method = "ora",
      database = BROWSER_PATHWAY_DATABASES,
      direction = c("up", "down"),
      unique = TRUE
    )
  ))
}

collect_pathway_inputs <- function(contrast) {
  expected <- expected_pathway_branches()
  manifest_path <- browser_pathway_manifest_path(contrast$experiment)
  manifest <- if (file.exists(manifest_path)) {
    tryCatch(fread(manifest_path), error = function(e) data.table())
  } else {
    data.table()
  }
  required <- c(BROWSER_PATHWAY_KEYS, "contrast_group", "contrast_id")
  if (all(required %in% names(manifest))) {
    manifest <- manifest[
      contrast_group == contrast$contrast_group &
        contrast_id == contrast$contrast_id
    ]
    manifest <- unique(manifest, by = BROWSER_PATHWAY_KEYS, fromLast = TRUE)
  } else {
    manifest <- data.table(
      analysis_id = character(), method = character(), database = character(),
      direction = character(), status = character(), path = character(),
      source_signature = character()
    )
  }
  branches <- merge(
    expected, manifest,
    by = BROWSER_PATHWAY_KEYS,
    all.x = TRUE,
    sort = FALSE
  )

  result_paths <- browser_result_paths(contrast)
  source_signatures <- vapply(result_paths, file_signature, character(1))
  branches[, expected_source_signature := unname(source_signatures[analysis_id])]
  branches[
    !is.na(status) & !is.na(source_signature) &
      source_signature != expected_source_signature,
    status := "stale"
  ]

  ready_status <- c("complete", "reused")
  resolved_status <- c(
    ready_status, "complete_empty", "skipped_too_few_genes"
  )
  valid_file <- !is.na(branches$path) & file.exists(branches$path)
  branches[status %in% ready_status & !valid_file, status := "missing_file"]
  resolved <- !is.na(branches$status) & branches$status %in% resolved_status
  failed <- !is.na(branches$status) & branches$status == "failed"
  status <- list(
    expected = nrow(branches),
    resolved = sum(resolved, na.rm = TRUE),
    failed = sum(failed, na.rm = TRUE),
    missing = nrow(branches) - sum(resolved) - sum(failed)
  )
  status$partial <- status$resolved < status$expected

  ready <- branches[status %in% ready_status]
  signature_paths <- c(manifest_path, ready$path)
  branch_signature <- paste(
    branches$analysis_id, branches$method, branches$database,
    branches$direction, branches$status, branches$source_signature,
    collapse = "|"
  )
  list(
    branches = branches,
    ready = ready,
    status = status,
    signature = paste(file_signature(signature_paths), branch_signature, sep = "|")
  )
}

run_browser()
