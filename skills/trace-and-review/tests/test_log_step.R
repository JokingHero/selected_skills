# Run from the skill directory with Rscript --vanilla tests/test_log_step.R
Sys.setenv(TRACE = "1")
source("scripts/log_step.R")
messages <- character()
options(tidylog.display = list(function(x) messages <<- c(messages, x)))
expect_log <- function(x, key, ...) {
  n <- length(messages)
  stopifnot(identical(x, log_step(x, key, key)), length(messages) == n + 1L)
  for (field in c(...)) stopifnot(grepl(field, messages[n + 1L], fixed = TRUE))
}

expect_log(data.frame(a = 1:2), "x", "2 rows x 1 cols")
expect_log(data.frame(a = 1:5), "y", "5 rows x 1 cols")
expect_log(data.frame(b = NA), "x", "rows -1", "+cols: b", "-cols: a", "NA cells: 1")

dt <- data.table::data.table(a = 1:2)
expect_log(dt, "dt", "2 rows")
dt[, b := a + 1]
expect_log(dt, "dt", "+cols: b")

m <- matrix(1:6, ncol = 2)
expect_log(m, "matrix", "3 rows x 2 cols")
se <- SummarizedExperiment::SummarizedExperiment(assays = list(counts = m))
expect_log(se, "se", "3 rows x 2 cols")

g <- GenomicRanges::GRanges(c("chr1:1-5", "chr1:2-4", "chr1:9-11"))
h <- GenomicRanges::findOverlaps(g, g)
expect_log(g, "g", "3 ranges")
expect_log(g[1], "g", "1 range", "ranges -2")
expect_log(h, "h", "5 hits")
expect_log(h[1:2], "h", "2 hits", "hits -3")

# Preserve significant whitespace without introducing unbounded lines.
strings <- data.frame(before = c(" a  b ", "a\tb\nc", ""))
log_step(strings, "clean", probe = function(d) list(examples = d))
for (token in c('" a  b "', "a\\tb\\nc", '""')) {
  stopifnot(grepl(token, tail(messages, 1), fixed = TRUE))
}

# Probe tables, bounds and pass-through
wide <- data.table::as.data.table(matrix(c(rep(strrep("z", 100), 5), "hidden"), 6, 8))
original <- data.table::copy(wide)
log_step(data.frame(old = 1), "before", "wide")
out <- log_step(wide, "wide", "wide", probe = function(d) list(preview = d))
msg <- tail(messages, 1)
stopifnot(identical(out, original), identical(wide, original),
          grepl("truncated from 6 x 8", msg), grepl("... (+2)", msg, fixed = TRUE),
          !grepl("hidden|V7|z{33}", msg), length(strsplit(msg, "\n")[[1]]) == 8L)
log_step(m, "matrix", probe = function(d) list(preview = d, empty = d[0, ]))
stopifnot(grepl("empty: empty (0 x 2)", tail(messages, 1), fixed = TRUE))

# An expanding join, group totals, sort and log2 all yield different evidence.
x <- data.frame(id = 3:0, v = c(8, 0, 2, -1))
labels <- data.frame(id = c(1, 2, 3, 3), group = c("A", "A", "B", "B"))
x <- log_step(x[x$v >= 0, ], "[01] filter", "pipeline")
x <- log_step(merge(x, labels, by = "id", all.x = TRUE), "[02] join", "pipeline")
stopifnot(grepl("rows +1", tail(messages, 1), fixed = TRUE))
x$v <- x$v / ave(x$v, x$group, FUN = sum)
log_step(x, "[03] normalize", "pipeline", probe = function(d) list(totals = aggregate(v ~ group, d, sum)))
stopifnot(grepl("A +1\n +B +1", tail(messages, 1)))
x <- x[order(-x$id), ]
log_step(x, "[04] sort", "pipeline", probe = function(d) list(first_id = d$id[1]))
stopifnot(grepl("first_id=3", tail(messages, 1)))
before <- x$v
x$v <- log2(x$v)
log_step(x, "[05] log2", "pipeline", probe = function(d) list(
  neg_inf = sum(d$v == -Inf), pairs = data.frame(before, after = d$v)))
stopifnot(grepl("rows +0 | neg_inf=1", tail(messages, 1), fixed = TRUE),
          grepl("0 +\\-Inf", tail(messages, 1)))

Sys.setenv(TRACE = "0")
source("scripts/log_step.R")
n <- length(messages)
dup <- data.frame(id = c(1, 1))
stopifnot(!TRACE, identical(log_step(dup, "read", probe = function(d) stop("probe executed")), dup), length(messages) == n,
          !length(ls(.log_step_seen, all.names = TRUE)),
          identical(pointblank::rows_distinct(dup, id, active = TRACE), dup))
original_check <- function(x) stopifnot(!anyDuplicated(x$id))
stopifnot(inherits(try(original_check(dup), silent = TRUE), "try-error"))
message("R trace checks passed")
