# Project-facing configuration for browser.R. Copy this directory into a project,
# then change only this file unless browser behavior itself must change.

project_root <- normalizePath(
  Sys.getenv("DESEQ_BROWSER_PROJECT", getwd()), mustWork = FALSE
)

safe_file_name <- function(x) {
  x <- gsub("[^A-Za-z0-9._-]+", "_", as.character(x))
  gsub("^_+|_+$", "", x)
}

browser_config <- list(
  version = "deseq-browser-v1",
  regions = c("cds", "initiation", "elongating", "termination"),
  padj_threshold = 0.05,
  lfc_threshold = 1,
  go_min_genes = 5L,
  pathway_top_n = 20L,
  pathway_databases = c("go", "kegg", "msigdb"),
  contrast_catalog = file.path(project_root, "data", "contrasts", "contrasts.csv"),
  annotation_path = function(species) {
    file.path(project_root, "tables", "annotation",
              paste0("cds_annotation_", species, ".csv"))
  },
  gene_group_path = function(species) {
    file.path(project_root, "tables", "gene_groups",
              paste0("gene_groups_", species, ".csv"))
  },
  result_path = function(contrast, analysis_id) {
    file.path(
      project_root, "tables", as.character(contrast$experiment[1]), "deseq",
      "results", safe_file_name(contrast$contrast_id[1]),
      paste0(analysis_id, ".csv")
    )
  },
  pathway_manifest_path = function(experiment) {
    file.path(project_root, "tables", experiment, "pathway", "manifests",
              "results.csv")
  },
  browser_manifest_path = function(experiment) {
    file.path(project_root, "tables", experiment, "deseq", "manifests",
              "browser.csv")
  },
  output_path = function(contrast) {
    file.path(
      project_root, "figures", as.character(contrast$experiment[1]), "deseq",
      safe_file_name(contrast$contrast_id[1]), "browser.html"
    )
  },
  orgdb_package = function(species) {
    switch(
      species,
      human = "org.Hs.eg.db",
      mouse = "org.Mm.eg.db",
      stop("No OrgDb adapter for species: ", species)
    )
  },
  highlight_colors = c(
    "#648FFF", "#DC267F", "#FE6100", "#785EF0", "#FFB000",
    "#23CC90", "#3844D4", "#41DDE6", "#B4761E", "#0F9B8E",
    "#9C2F5B", "#7A8C1F", "#C45BD0", "#1F6FB2", "#E08A3C",
    "#4B5563"
  ),
  regulation_colors = c(
    "not tested" = "#E0E0E0",
    "no clear change" = "#B8B8B8",
    "forwarded" = "#648FFF",
    "translation-driven" = "#DC267F",
    "buffered" = "#FFB000",
    "intensified" = "#785EF0",
    "inverse" = "#FE6100"
  ),
  gene_group_colors = character(),
  # Optional data.frame with go_id, panel, category. These entries are pinned
  # above the searchable GO index; leave empty when no curated panels exist.
  go_panels = data.frame(
    go_id = character(), panel = character(), category = character(),
    stringsAsFactors = FALSE
  )
)

validate_browser_adapter <- function(config) {
  required <- c(
    "version", "regions", "padj_threshold", "lfc_threshold", "go_min_genes",
    "pathway_top_n", "pathway_databases", "contrast_catalog",
    "annotation_path", "gene_group_path", "result_path",
    "pathway_manifest_path", "browser_manifest_path", "output_path",
    "orgdb_package", "highlight_colors", "regulation_colors",
    "gene_group_colors", "go_panels"
  )
  missing <- setdiff(required, names(config))
  if (length(missing)) {
    stop("Browser adapter lacks: ", paste(missing, collapse = ", "))
  }
  callable <- c(
    "annotation_path", "gene_group_path", "result_path",
    "pathway_manifest_path", "browser_manifest_path", "output_path",
    "orgdb_package"
  )
  if (any(!vapply(config[callable], is.function, logical(1)))) {
    stop("Browser path/species adapters must be functions")
  }
  if (!length(config$regions) || anyDuplicated(config$regions)) {
    stop("Browser regions must be unique and nonempty")
  }
  colors <- toupper(config$highlight_colors)
  if (!length(colors) || anyNA(colors) || anyDuplicated(colors) ||
      any(!grepl("^#[0-9A-F]{6}$", colors))) {
    stop("Browser highlight colors must be unique six-digit hex values")
  }
  invisible(TRUE)
}

PVAL <- browser_config$padj_threshold
L2FC <- browser_config$lfc_threshold
DTE_REGULATION_COLORS <- browser_config$regulation_colors
GENE_GROUP_COLORS <- browser_config$gene_group_colors

deseq_force <- function() {
  identical(Sys.getenv("DESEQ_BROWSER_FORCE", ""), "1")
}

selected_contrasts <- function() {
  path <- browser_config$contrast_catalog
  if (!file.exists(path)) stop("Missing contrast catalog: ", path)
  dt <- data.table::fread(path)
  required <- c("experiment", "species", "stage", "contrast_group", "contrast_id")
  missing <- setdiff(required, names(dt))
  if (length(missing)) {
    stop("Contrast catalog lacks: ", paste(missing, collapse = ", "))
  }
  if ("enabled" %in% names(dt)) dt <- dt[as.logical(enabled)]
  if (!"effect_formula" %in% names(dt)) dt[, effect_formula := contrast_id]
  dt
}

experiment_species <- function(experiment) {
  contrasts <- selected_contrasts()
  experiment_name <- as.character(experiment)[1]
  values <- unique(as.character(
    contrasts[contrasts$experiment == experiment_name, species]
  ))
  if (length(values) != 1L) {
    stop("Experiment must map to exactly one species: ", experiment)
  }
  values
}

contrast_formula <- function(contrast) {
  value <- as.character(contrast$effect_formula[1])
  if (!length(value) || is.na(value) || !nzchar(value)) {
    value <- as.character(contrast$contrast_id[1])
  }
  value
}

result_path <- function(contrast, analysis_id) {
  browser_config$result_path(contrast, analysis_id)
}

pathway_manifest_path <- function(experiment) {
  browser_config$pathway_manifest_path(experiment)
}

browser_manifest_file <- function(experiment) {
  browser_config$browser_manifest_path(experiment)
}

browser_output_path <- function(contrast) {
  browser_config$output_path(contrast)
}

browser_dependency_paths <- function(contrast) {
  species <- experiment_species(as.character(contrast$experiment[1]))
  c(
    browser_config$contrast_catalog,
    browser_config$annotation_path(species),
    browser_config$gene_group_path(species),
    browser_config$pathway_manifest_path(as.character(contrast$experiment[1]))
  )
}

file_signature <- function(paths) {
  paths <- unique(as.character(paths))
  paths <- paths[!is.na(paths) & nzchar(paths)]
  if (!length(paths)) return("")
  info <- file.info(paths)
  paste(paths, info$size, as.numeric(info$mtime), collapse = "|")
}

write_manifest <- function(dt, path) {
  dir.create(dirname(path), recursive = TRUE, showWarnings = FALSE)
  data.table::fwrite(dt, path)
  invisible(dt)
}

read_annotation <- function(species) {
  path <- browser_config$annotation_path(species)
  if (!file.exists(path)) stop("Missing browser annotation: ", path)
  dt <- data.table::fread(path)
  required <- c("tx_id", "gene_id", "gene_symbol")
  missing <- setdiff(required, names(dt))
  if (length(missing)) {
    stop("Browser annotation lacks: ", paste(missing, collapse = ", "))
  }
  if (anyDuplicated(dt$tx_id)) stop("Browser annotation has duplicate tx_id")

  blank_columns <- c(
    "gene_description", "biotype", "GO", "GO_BP_terms", "GO_CC_terms",
    "GO_MF_terms", "KEGG_pathways"
  )
  for (column in setdiff(blank_columns, names(dt))) dt[, (column) := ""]
  for (column in blank_columns) {
    dt[, (column) := as.character(get(column))]
    data.table::set(dt, which(is.na(dt[[column]])), column, "")
  }
  dt[is.na(gene_symbol) | !nzchar(gene_symbol), gene_symbol := tx_id]
  dt[is.na(gene_id), gene_id := ""]

  if (!"feature_type" %in% names(dt)) {
    vaccine <- if ("is_vaccine" %in% names(dt)) dt$is_vaccine %in% TRUE else FALSE
    ivt <- if ("is_ivt" %in% names(dt)) dt$is_ivt %in% TRUE else FALSE
    dt[, feature_type := data.table::fifelse(
      vaccine, "Vaccine",
      data.table::fifelse(ivt, "IVT reporter", "Host")
    )]
  }
  dt
}

read_gene_groups <- function(species) {
  path <- browser_config$gene_group_path(species)
  if (!file.exists(path)) {
    return(data.table::data.table(
      tx_id = character(), group = character(), matched = logical()
    ))
  }
  dt <- data.table::fread(path)
  required <- c("tx_id", "group")
  missing <- setdiff(required, names(dt))
  if (length(missing)) {
    stop("Gene-group table lacks: ", paste(missing, collapse = ", "))
  }
  if (!"matched" %in% names(dt)) dt[, matched := TRUE]
  missing_colors <- setdiff(unique(dt$group), names(GENE_GROUP_COLORS))
  if (length(missing_colors)) {
    palette <- rep(browser_config$highlight_colors,
                   length.out = length(missing_colors))
    names(palette) <- missing_colors
    GENE_GROUP_COLORS <<- c(GENE_GROUP_COLORS, palette)
  }
  dt
}

cap_terms_for_hover <- function(x, limit = 12L) {
  values <- trimws(unlist(strsplit(as.character(x), ";", fixed = TRUE)))
  values <- unique(values[!is.na(values) & nzchar(values)])
  if (!length(values)) return("")
  suffix <- if (length(values) > limit) paste0("; +", length(values) - limit) else ""
  paste0(paste(head(values, limit), collapse = "; "), suffix)
}

browser_go_panels <- function() {
  panels <- data.table::as.data.table(browser_config$go_panels)
  if (!nrow(panels)) return(panels)
  required <- c("go_id", "panel", "category")
  missing <- setdiff(required, names(panels))
  if (length(missing)) {
    stop("GO panels lack: ", paste(missing, collapse = ", "))
  }
  unique(panels[, ..required])
}

get_species_orgdb <- function(species) {
  package <- browser_config$orgdb_package(species)
  if (!requireNamespace(package, quietly = TRUE)) {
    stop("Missing OrgDb package: ", package)
  }
  get(package, envir = asNamespace(package))
}
