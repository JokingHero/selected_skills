# Trace helpers from the trace-and-review skill.
# TRACE=0 (env var) turns logging and pointblank checks off: pass `active = TRACE` to checks.
TRACE <- Sys.getenv("TRACE", "1") != "0"

.log_step_seen <- new.env()

.trace_short <- function(x) {
  text <- as.character(x)
  text[is.na(text)] <- "NA"
  text <- gsub("\n", "\\n", text, fixed = TRUE)
  text <- gsub("\r", "\\r", text, fixed = TRUE)
  text <- gsub("\t", "\\t", text, fixed = TRUE)
  quote <- grepl("^$|^ | $|  ", text)
  if (any(quote)) text[quote] <- paste0('"', text[quote], '"')
  long <- nchar(text) > 32L
  text[long] <- paste0(substr(text[long], 1, 29), "...")
  text
}

.trace_columns <- function(x) {
  extra <- if (length(x) > 6) sprintf(", ... (+%d)", length(x) - 6) else ""
  paste0(paste(.trace_short(head(x, 6)), collapse = ", "), extra)
}

.trace_probe <- function(values) {
  stopifnot("probe must return a named list" = is.list(values) && !is.null(names(values)))
  metrics <- tables <- character()
  for (name in names(values)) {
    v <- values[[name]]
    label <- .trace_short(name)
    if (!is.data.frame(v) && !is.matrix(v)) {
      stopifnot("probe metrics must be scalars" = length(v) == 1L)
      metrics <- c(metrics, paste0(" | ", label, "=", .trace_short(v)))
      next
    }
    size <- sprintf("%d x %d", nrow(v), ncol(v))
    if (!nrow(v) || !ncol(v)) {
      tables <- c(tables, sprintf("%s: empty (%s)", label, size))
      next
    }
    note <- if (nrow(v) > 5 || ncol(v) > 6) paste0(" (truncated from ", size, ")") else ""
    cols <- lapply(seq_len(min(6L, ncol(v))), function(i) {
      rows <- seq_len(min(5L, nrow(v)))
      x <- if (is.matrix(v)) v[rows, i] else v[[i]][rows]
      header <- if (is.null(colnames(v))) i else colnames(v)[i]
      format(.trace_short(c(as.character(header), as.character(x))), justify = "left")
    })
    tables <- c(tables, paste0(label, note, ":"), trimws(do.call(paste, c(cols, sep = "  ")), "right"))
  }
  paste0(c(metrics, if (length(tables)) paste0("\n    ", tables)), collapse = "")
}

# Log shape of x after a step, with change since the last log_step() call with the same key.
# key names the object being tracked. Default: the variable name (`log_step(dt, ...)` -> "dt").
# Inside a pipe chain pass it explicitly: `... |> log_step("drop ctrl", "dat")`, else deltas
# compare against whatever was last logged under the shared key ".".
# Works for data.frame, data.table, matrix and Bioconductor objects (anything with dim()).
# Output goes through options("tidylog.display"), so it lands wherever tidylog output goes.
# Optional read-only probe(x) returns a named list of scalars and example tables.
log_step <- function(x, label, key = NULL, probe = NULL) {
  if (!TRACE) return(invisible(x))
  if (is.null(key)) {
    expr <- substitute(x)
    key <- if (is.name(expr)) as.character(expr) else "."
  }
  d <- dim(x)
  unit <- "rows"
  if (is.null(d)) {
    unit <- if (inherits(x, "GRanges")) "ranges" else if (inherits(x, "Hits")) "hits" else "elements"
    d <- length(x)
  }
  cols <- if (is.data.frame(x)) paste0(names(x)) else NULL  # paste0: data.table := edits names in place
  noun <- if (d[1] == 1) sub("s$", "", unit) else unit
  msg <- sprintf("%s: %s %s", label, format(d[1], big.mark = ","), noun)
  if (length(d) > 1) msg <- paste0(msg, " x ", d[2], " cols")
  prev <- .log_step_seen[[key]]
  if (identical(prev$unit, unit)) {
    dr <- d[1] - prev$d[1]
    pct <- if (dr != 0 && prev$d[1] > 0) sprintf(" (%+.0f%%)", 100 * dr / prev$d[1]) else ""
    msg <- paste0(msg, sprintf(" | %s %+d%s", unit, dr, pct))
    added <- setdiff(cols, prev$cols)
    dropped <- setdiff(prev$cols, cols)
    if (length(added)) msg <- paste0(msg, " | +cols: ", .trace_columns(added))
    if (length(dropped)) msg <- paste0(msg, " | -cols: ", .trace_columns(dropped))
  }
  if (!is.null(cols) && anyNA(x)) msg <- paste0(msg, sprintf(" | NA cells: %d", sum(is.na(x))))
  if (!is.null(probe)) msg <- paste0(msg, .trace_probe(probe(x)))
  assign(key, list(d = d, cols = cols, unit = unit), envir = .log_step_seen)
  display <- getOption("tidylog.display")
  if (is.null(display)) display <- list(message)
  for (f in display) f(msg)
  invisible(x)
}
