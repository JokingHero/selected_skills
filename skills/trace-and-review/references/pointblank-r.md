# pointblank tutorial (R, v0.12.4): direct checks in a pipeline

Use a probe to explore uncertain behavior. Reserve assertions for established requirements. For example, first measure how often a lookup expands rows. Require distinct keys only when the intended relationship demands them. Place the diagnostic before the assertion so a failure leaves evidence.

Use pointblank's **direct mode**. Call a check function on a data frame. If the check passes, it returns the data unchanged, so it fits inside a pipe. If any row fails, it calls `stop()`. No agent, `interrogate()` or report is needed.

```r
library(pointblank)                         # trace: attach BEFORE the script's own packages
library(dplyr)
TRACE <- Sys.getenv("TRACE", "1") != "0"   # trace:

d <- tibble(id = 1:4, g = c("a", "b", NA, "a"), x = c(1, NA, 3, 4))
d <- d |>
  rows_distinct(id, active = TRACE) |>                         # trace: key unique
  col_vals_between(x, 0, 10, na_pass = TRUE, active = TRACE)   # trace: range, NA allowed
```

- This inline pattern loads pointblank in both modes. Pass `active = TRACE` to each added check. With conditional loading, use `if (TRACE)` around the entire standalone check instead. Guard any diagnostic preparation the same way. Leave existing project checks unchanged.
- A failure message looks like this: `Exceedance of failed test units where values in 'g' should not have been NULL. ... failure level (1) >= failure threshold (1)`. The failure level is the number of failing rows.

## Column selection (0.12+)

- `columns` takes tidyselect: `x`, `c(id, g)`, `starts_with("cpm_")`, `where(is.numeric)`.
- `vars(id, g)` still works but is superseded. Write `c()`.
- Pass a character vector from a variable with `all_of(keys)`: `rows_distinct(all_of(keys))`.

## Check menu by step type

| After this step | Check (all take `active = TRACE`) |
|---|---|
| read file | `col_exists(c(id, g, x))`, `col_schema_match(col_schema(id = "integer", g = "character"))`, `col_is_numeric(x)` |
| any step that must keep rows | `row_count_match(before_df)` (compares with another table) or `row_count_match(4)` |
| before a many-to-one lookup | `rows_distinct(key)` on the lookup table, using the full key |
| after a left lookup | verify required keys matched. Use `col_vals_not_null(new_col)` only for mandatory payloads |
| filter | `specially(fn = function(x) nrow(x) > 0)` so the result is not empty |
| mutate | `col_vals_not_null(new)`, `col_vals_between(new, lo, hi)`, `col_vals_in_set(new, c(...))` |
| relation between columns | `col_vals_expr(expr(end >= start), na_pass = TRUE)` |
| summarise / count | `rows_distinct(c(group_cols))`, `col_vals_gte(n, 1)` |
| pivot_wider | `col_exists(c(expected_new_cols))`, `col_vals_not_null(...)` if no gaps are allowed |
| anything else | `specially(fn = function(x) <logical scalar or vector>)` |

Verified behavior:

```r
d |> col_vals_not_null(c(id, g))                    # STOP: g has an NA
d |> col_vals_in_set(g, c("a", "b"))                # STOP: NA is not in the set
d |> col_vals_in_set(g, c("a", "b", NA))            # PASS: list NA explicitly to allow it
d |> row_count_match(d |> filter(id > 1))           # STOP: "Row counts for the two tables did not match."
d |> col_vals_expr(expr(x >= id), na_pass = TRUE)   # PASS
d |> specially(fn = function(x) nrow(x) > 0)        # PASS
```

## Checking a subset only: `preconditions`

```r
d |> col_vals_not_null(x, preconditions = ~ . %>% filter(g == "a"))   # check x only where g == "a"
```

The precondition transforms the data only for the check. The pipe still returns the original `d`.

## Changing what a failure does: `actions`

Default (no `actions`): stop if 1 or more rows fail. Keep this for tracing.

```r
d |> col_vals_not_null(x, actions = warn_on_fail())             # warn, keep going
d |> col_vals_not_null(x, actions = stop_on_fail(stop_at = 2))  # stop only if >= 2 rows fail
d |> col_vals_not_null(x, actions = action_levels(warn_at = 1, stop_at = 5))
```

- Use **integer** thresholds. In 0.12.4 a fractional one such as `stop_on_fail(stop_at = 0.3)` stops even at a 0.25 failure rate (it reports "0.25 >= 0.3"). This is a bug.
- `error_on_fail()` and `action_levels(error = ...)` exist only in the development version. They are not in CRAN 0.12.4.
- Use `warn_on_fail()` only for checks the user has agreed are soft. A soft check that fails silently in production gives no protection.

## Logical tests instead of stopping: `test_*`

```r
if (!test_rows_distinct(d, id)) message("duplicate ids")    # returns TRUE or FALSE
test_col_vals_not_null(d, x)                                 # FALSE
```

Use `test_*` for branching. Use `expect_*` inside testthat tests.

## Where checks go

- Split consecutive joins into named steps and check each result. tidylog labels the next join with the check's expression.
- A check at the top level of a script prints the table, because it returns the data visibly. Assign the result or wrap it in `invisible()`:
  ```r
  invisible(dt |> col_vals_not_null(cpm, active = TRACE))   # trace:
  ```
- Checks run on a data.table, because a data.table is a data.frame. For a Bioconductor object, check `as.data.frame(colData(se))` or `as.data.frame(rowData(se))` (see datatable-base-bioc.md).

## Gotchas

- `na_pass = FALSE` is the default for the value checks, so NA counts as a failure. Since 0.12.3 this includes `col_vals_expr()`. Set `na_pass = TRUE` when NA is allowed.
- `col_vals_in_set()` fails on NA unless NA is in the set.
- `col_schema_match()` checks column order by default. Set `in_order = FALSE` if order does not matter, and `complete = FALSE` to check only a subset of columns.
- The `log4r_step()` logging is deprecated. Do not use it.
- pointblank re-exports `between`, `case_when`, `vars`, `expr` and `%>%`. If it is attached after data.table, `between()` silently becomes dplyr's version. Attach pointblank first.
