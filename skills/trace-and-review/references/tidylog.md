# tidylog tutorial (R, v1.1.0)

tidylog wraps dplyr and tidyr verbs. Each wrapped call prints one line on what changed: rows removed, columns added, NA values created, and join match counts. Code does not change; only the attach changes.

## Setup with the TRACE switch

```r
library(dplyr)
library(tidyr)
TRACE <- Sys.getenv("TRACE", "1") != "0"                      # trace:
if (TRACE) library(tidylog, warn.conflicts = FALSE)            # trace: attach AFTER dplyr/tidyr
```

- Attach it last. If dplyr is attached after tidylog, dplyr's verbs mask tidylog's and nothing prints.
- With `TRACE=0` tidylog is never attached, so the verbs run as plain dplyr with no overhead. tidylog's join stats run two extra joins on each join, which costs time on large data.
- For a script that calls `dplyr::filter()` with the prefix, tidylog never sees the call. Keep the qualified call and add `log_step()` after it so TRACE=0 stays quiet.

## What it prints

```r
d <- tibble(id = 1:4, g = c("a", "b", NA, "a"), x = c(1, NA, 3, 4))
d |> filter(g != "b")
#> filter: removed 2 rows (50%), 2 rows remaining      <- NA row dropped too, silently in dplyr
d |> mutate(y = x * 2)
#> mutate: new variable 'y' (double) with 4 unique values and 25% NA
d |> drop_na(x)
#> drop_na: removed one row (25%), 3 rows remaining
d |> count(g)
#> count: now 3 rows and 2 columns, ungrouped
```

Read every line. These are the usual warning signs:
- a `filter` that removes more rows than expected, often NA rows (`NA != "b"` is NA, and filter drops it);
- `mutate ... with X% NA` on a column that should be complete;
- `summarise`/`count` row counts that do not match the number of groups you expect.

## When to add a probe

If tidylog reports exactly the evidence needed, keep its message and mark the verb with the source step ID. For example, a filter count may answer how many records remain. When you need the values, add a focused probe. A mutate message reporting zero new NAs can hide negative infinity.

```r
d <- d |>
  mutate(log_x = log2(x)) |>
  log_step("[02] log2", "d", probe = function(z) {
    list(infinite = sum(is.infinite(z$log_x)), pairs = head(z[c("x", "log_x")], 3))
  })
```

See [transformation diagnostics](transformation-diagnostics.md) for choosing examples.

## Joins: the most useful output

```r
genes <- tibble(gene = c("g1", "g2", "g2"), symbol = c("A", "B", "B2"))
counts <- tibble(gene = c("g1", "g2", "g3"), n = 1:3)
counts |> left_join(genes, by = "gene")
#> left_join: added one column (symbol)
#>            > rows only in counts  1                          <- g3 has no annotation -> NA symbol
#>            > rows only in genes  (0)
#>            > matched rows         3    (includes duplicates)
#>            >                     ===
#>            > rows total           4                          <- 3 rows in, 4 out: duplicate key in genes
```

- For a many-to-one left lookup, `rows total` must equal the number of rows in x. If it is larger, the lookup table has duplicate keys. Add `rows_distinct()` on the lookup key before the join (see pointblank-r.md).
- `rows only in x` > 0 means unmatched keys and NA columns. Decide whether that is expected.
- Labels show the left-hand expression. Keep a pointblank check out of the middle of a join chain, or the label becomes `col_vals_not_null(...)`. Split into named intermediates to check each join.

## Alternative to shell capture for interactive sessions

```r
log_file <- "trace.log"                                                          # trace:
log_to_file <- function(text) cat(text, file = log_file, sep = "\n", append = TRUE)  # trace:
if (TRACE) options(tidylog.display = list(message, log_to_file))                             # trace:
```

`log_step()` from `scripts/log_step.R` also writes through `tidylog.display`, so both kinds of log end up in one file in order. Use a distinct file per run. Avoid also piping to the same file with tee.

## Covered verbs

filter, filter_*, distinct, mutate, transmute, select, relocate, rename, *_join, group_by, ungroup, summarise, count, tally, add_count, add_tally, slice*, top_n, drop_na, replace_na, fill, pivot_longer, pivot_wider, separate_wider_*, uncount, gather, spread. Run `getNamespaceExports("tidylog")` for the exact list.

## Not covered (use `log_step()` from scripts/log_step.R)

- base R: `df[df$x > 0, ]`, `subset()`, `merge()`, `rbind()`, `aggregate()`, `df$new <- ...`
- data.table: `DT[i, j, by]`, `:=`, `merge.data.table`
- Bioconductor objects: `se[keep, ]`, `subsetByOverlaps()` and similar
- `arrange()`. Check ordering keys directly before lag, first or slicing. Shape alone cannot reveal reordering.

tidylog does work on a data.table passed to a dplyr verb, because the verb dispatches on data.frame.

## Gotchas

- Rscript prints messages to stderr. In Bash use `set -o pipefail` before `Rscript x.R 2>&1 | tee run.log` and check the exit status.
- Output from `suppressMessages()` blocks is lost. Do not wrap traced code in it.
- tidylog itself never stops the script. It only reports. Stopping is pointblank's job.
