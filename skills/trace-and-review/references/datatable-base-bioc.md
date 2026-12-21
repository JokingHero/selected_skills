# Tracing data.table, base R and Bioconductor steps (R)

tidylog does not see these steps. Log them with `log_step()` from `scripts/log_step.R`, and check them with pointblank (a data.table is a data.frame) or `stopifnot()`. Do not rewrite data.table or base code into dplyr just to get logging.

## Setup

Copy `scripts/log_step.R` into the project once, next to the scripts or in its `R/` dir, then:

```r
source("log_step.R")           # trace: defines TRACE and log_step()
if (TRACE) library(pointblank) # trace: before existing packages
```

`log_step(x, label, key, probe = NULL)` prints `label: rows x cols | rows +/-n (pct) | +cols | -cols | NA cells`. It compares with the last `log_step()` call that used the same key. The key defaults to the variable name, so log each object right after the step that changed it:

```r
dt <- fread("counts.csv");               log_step(dt, "read counts")    # trace:
dt <- dt[count > 50];                    log_step(dt, "count > 50")     # trace:
dt[, cpm := count / sum(count) * 1e6, by = sample_id]; log_step(dt, "add cpm")  # trace:
#> read counts: 20 rows x 3 cols
#> count > 50: 18 rows x 3 cols | rows -2 (-10%)
#> add cpm: 18 rows x 4 cols | rows +0 | +cols: cpm
```

- A `:=` step changes `dt` in place. `log_step(dt, ...)` after it still shows the new column.
- Inside a pipe, pass the key: `x <- dt |> some_fn() |> log_step("step", "x")`. Without it, the delta compares against the shared key ".".
- Output goes through `options(tidylog.display)`, the same place as tidylog output (see tidylog.md for logging to a file).
- `TRACE=0` makes `log_step()` return its input and print nothing.

## Observe an in-place change

For a by-reference update, save a few inputs before the edit. Here the assignment preserves positions. If positions can change, match by key instead.

```r
if (TRACE) old <- data.table::copy(head(dt$label, 3))       # trace:
dt[, label := trimws(label)]
log_step(dt, "[03] trim labels", "dt", probe = function(d) {
  list(empty = sum(d$label == "", na.rm = TRUE),
       pairs = data.frame(before = paste0("[", old, "]"),
                          after = paste0("[", head(d$label, 3), "]")))
})
```

Return a named list of scalars and tables. See [transformation diagnostics](transformation-diagnostics.md) for grouped totals and display limits.

## data.table joins

Establish the intended relationship first. This example assumes a many-to-one left lookup with mandatory symbols. For intentional expansion, verify the number of matches per input key.

```r
genes <- fread("genes.csv")
if (TRACE) invisible(genes |> rows_distinct(gene))            # trace: STOP if lookup has dup keys
#> Error: Exceedance of failed test units where there weren't distinct rows across all columns.
#> ... failure level (2) >= failure threshold (1)     <- 2 rows share key g3 (the text says
#>                                                      "all columns" even when one is selected)
m <- merge(dt, genes, by = "gene", all.x = TRUE); log_step(m, "merge genes", key = "dt")  # trace:
#> merge genes: 22 rows x 5 cols | rows +4 (+22%) | +cols: symbol   <- without the check, rows inflate
if (TRACE) invisible(m |> row_count_match(dt))                # trace: left join kept n rows
if (TRACE) invisible(m |> col_vals_not_null(symbol))          # trace: only if every key must match
```

The same left lookup checks apply to `genes[dt, on = "gene"]` (keeps all rows of `dt`) when gene is unique in genes. For `dt[genes, on = "gene", nomatch = NULL]` (inner join), check unmatched keys and expected multiplicity instead of requiring unchanged row counts.

Steps to log in data.table code:
- `dt[i]` and `dt[i, j, by]` that assign a new object;
- every `:=`, `set()` or `setnames()` that a later step relies on;
- `merge()`, `rbindlist()` and `dcast()`/`melt()`: check `col_exists()` on the columns you expect after a reshape;
- `unique(dt, by = ...)`. Log the rows it removed.

## Base R

```r
d0 <- read.csv("x.csv");                      log_step(d0, "read")     # trace:
d0 <- d0[!is.na(d0$a), , drop = FALSE];      log_step(d0, "drop NA a") # trace:
d0$b <- d0$a * 2;                             log_step(d0, "add b")    # trace:
#> read: 3 rows x 1 cols | NA cells: 1
#> drop NA a: 2 rows x 1 cols | rows -1 (-33%)
#> add b: 2 rows x 2 cols | rows +0 | +cols: b
```

Watch for these base R traps:
- `df[df$x > 0, ]` keeps NA rows as all-NA rows. Use `which()` or `!is.na()`.
- `merge()` defaults to an inner join (`all = FALSE`).
- `df[, 1]` drops to a vector unless `drop = FALSE`.

## Bioconductor objects

`log_step()` works on anything with `dim()`. For `SummarizedExperiment`/`DESeqDataSet`, rows are features and columns are samples:

```r
log_step(se, "[01] build se", "se", probe = function(x) {
  list(aligned = identical(colnames(x), x$sample_id),
       samples = head(data.frame(assay_id = colnames(x), metadata_id = x$sample_id), 3))
})
se <- se[rowSums(assay(se)) > 0, ];  log_step(se, "drop zero rows")  # trace:
#> drop zero rows: 3 rows x 2 cols | rows -1 (-25%)
```

Run pointblank on the metadata tables:

```r
if (TRACE) invisible(as.data.frame(colData(se)) |> col_vals_in_set(condition, c("ctrl", "treat")))  # trace:
if (TRACE) invisible(as.data.frame(rowData(se)) |> rows_distinct(gene_id))                          # trace:
```

For invariants on the object itself, use named `stopifnot()` behind `TRACE`. The name becomes the error message:

```r
if (TRACE) stopifnot(                                                         # trace:
  "colnames(se) must match colData sample_id" = identical(colnames(se), se$sample_id),
  "NA in counts" = !anyNA(assay(se))
)
```

For GRanges, log_step reports the number of ranges. For Hits, it reports matching pairs. Use different tracking keys. One query can produce several hits or none.

```r
log_step(gr, "input", "ranges")                           # trace:
hits <- findOverlaps(gr, annotation)
log_step(hits, "[02] overlap pairs", "hits", probe = function(h) {
  list(queries_with_hits = length(unique(S4Vectors::queryHits(h))),
       pairs = as.data.frame(head(h, 3)))
})
```

Before constructing the object, compare assay column IDs with the original metadata IDs in order. A check against metadata already copied from the assay can miss swapped labels.

Common Bioconductor invariants:
- sample order in the assay matches colData;
- design factors have at least 2 levels, with the reference level set;
- no NA or negative counts;
- the `GRanges` seqlevels style matches the annotation (`seqlevelsStyle()`);
- the number of ranges in and out of `subsetByOverlaps()`/`findOverlaps()` (log both).
