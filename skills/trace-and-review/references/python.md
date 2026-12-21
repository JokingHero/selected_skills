# Tracing pandas and polars pipelines (Python)

| Job | Tool |
|---|---|
| Log each step (like tidylog) | `log_step()` from `scripts/log_step.py`. No maintained package does this: pandas-log has had no release since 2020, before pandas 2, so do not use it. |
| Check data and stop on failure (like pointblank) | **pointblank** for Python (v1.5.0, posit-dev). Same check names as R; runs on pandas and polars. |
| Join key checks | built in: pandas `merge(validate=, indicator=)`, polars `join(validate=)` |

pandera (`DataFrameSchema.validate`) is a valid alternative for schema checks. Use one tool per project, not both. If the project already uses pandera, keep it.

## Setup

Copy `scripts/log_step.py` into the project once (next to the scripts, or into its utils package), then:

```python
from log_step import TRACE, check, log_join, log_step  # trace: TRACE=0 env var turns all of it off
```

For active check() calls, pointblank must be installed (`pip install pointblank`). Ask before installing anything into the user's environment.

## log_step: shape and custom measurements

`log_step(df, label, key, probe=None)` prints through the `logging` logger `"trace"`. It compares against the last call with the same `key`. Use the name of the object the chain builds as the key:

```python
dat = (
    counts.pipe(log_step, "[01] read counts", "dat")
    .pipe(log_join, genes, "[02] merge genes", "dat", on="gene", how="left")
    .query("count > 50").pipe(log_step, "[03] count > 50", "dat",
        probe=lambda d: {"min_retained": d["count"].min()})
)
# Example excerpt
#> [01] read counts: 20 rows x 3 cols
#> [02] merge genes: 25 rows x 4 cols | rows +5 (+25%) | +cols: symbol
#> [03] count > 50: 22 rows x 4 cols | rows -3 (-12%) | min_retained=51
```

- The same call works on a polars DataFrame (`.pipe` exists in both libraries).
- Statements outside a chain work too: `dat["cpm"] = ...` followed by `log_step(dat, "add cpm", "dat")`.
- Use the console and tee instructions in SKILL.md. Adding a file handler for the same path duplicates output.

A probe sees the result, including after `log_join()`. Return a dict of scalars and DataFrames. For a Polars conversion, show the original strings that failed to parse.

```python
def inspect_parse(d):
    failed = d.filter(d["raw"].is_not_null() & d["parsed"].is_null())
    return {"failed": failed.height, "examples": failed.select("raw", "parsed").head(3)}

log_step(dat, "[04] parse", "dat", probe=inspect_parse)
```

See [transformation diagnostics](transformation-diagnostics.md) for a pandas example and output limits.

## check: pointblank checks that stop the script

`check(df, build)` builds `pb.Validate(df)`, runs `interrogate()`, then `assert_passing()`. That raises `AssertionError` with one line per failed step. It returns `df` unchanged, so it fits in `.pipe`:

```python
dat = dat.pipe(check, lambda v: v
    .col_exists(["sample_id", "symbol"])
    .col_vals_not_null("symbol")
    .rows_distinct(["sample_id", "gene"]))
#> AssertionError: The following assertions failed:
#> - Step 4: Expect entirely distinct rows across `sample_id`, `gene`.   <- g3 duplicated by the join
```

A list in `col_exists`/`col_vals_*` becomes one step per column, so "Step 4" counts columns, not method calls. For pandas, inspect a bounded selection such as `df.loc[df.duplicated("k", keep=False), ["k"]].head(3)`.

With `TRACE=0`, `check` returns `df` without importing pointblank. Each step also takes `active=` if a single check needs its own switch.

## Check menu (pointblank-py; columns are strings or lists)

| After this step | Check |
|---|---|
| read file | `.col_exists(["a", "b"])`, `.col_schema_match(pb.Schema(columns=[("id", "int64"), ("g", "str")]))` |
| step that must keep rows | `.row_count_match(before_df)` or `.row_count_match(20)` |
| before a join, on the lookup | `.rows_distinct("key")` (argument name: `columns_subset`) |
| after a left join | `.col_vals_not_null("new_col")` if every key must match |
| filter | `.specially(lambda d: len(d) > 0)` |
| new column | `.col_vals_not_null`, `.col_vals_between("x", lo, hi, na_pass=True)`, `.col_vals_in_set("g", ["a", "b"])` |
| relation between columns | `.col_vals_expr(lambda d: d["end"] >= d["start"])` for pandas, `.col_vals_expr(pl.col("end") >= pl.col("start"))` for polars |
| group/aggregate | `.rows_distinct(["symbol", "group"])` |
| subset only | any check with `pre=lambda d: d[d["g"] == "a"]` |

## Missing values and types

For Polars, log_step counts nulls and floating-point NaNs separately. Test both when either would invalidate a result.
- pandas 3 string columns have dtype `str`, not `object`. Print `pb.Schema(tbl=df)` to see the dtypes pointblank reads, then copy them into the schema.
- polars dtype names are `Int64`, `String`, `Float64`.
- NA fails `col_vals_in_set` unless `None` is in the set. NA also fails `col_vals_expr`. Allow it explicitly: `(d["x"] >= d["id"]) | d["x"].isna()`, or `| pl.col("x").is_null()` in polars.
- Column selectors such as `pb.starts_with("cpm_")` work in place of a name list.

## Joins

For a documented many-to-one lookup, add `trace_validate="m:1"`. Use `"1:1"` or `"1:m"` for other declared relationships. For intentional many-to-many joins, verify multiplicities and expected totals instead of imposing uniqueness.

```python
dat = log_join(counts, genes, "join genes", "dat", on="gene", how="left", trace_validate="m:1")  # trace:
```

- Preserve every original join argument. Native `validate=` stays active with tracing off and takes precedence over `trace_validate=`. If the project already sets validation and you need an additional constraint, check the relevant table separately with `check()`.
- With `TRACE=0`, only the native join runs. Put any separate diagnostics behind `if TRACE:`.
- Counts describe unmatched input rows and matched pairs, including duplicates. Match counts can exceed the number of input rows. Check unmatched keys separately from missing payload values.
- The helper supports eager frames, named column keys and pandas index joins. For cross joins or unsupported expressions, rely on the logged output shape and check the intended relationship explicitly. Keep lazy pipelines lazy and inspect materialized boundaries.

## Gotchas

- pandas `query("g != 'ctrl'")` can retain missing rows. Verify behavior on the actual dtype. R `filter(g != "ctrl")` drops them. Check NA in the filter column before filtering.
- `groupby()` drops NaN keys silently unless `dropna=False`. A sample with a missing group disappears at the aggregation step.
- `pivot()` raises on duplicate index/column pairs. `pivot_table()` aggregates them silently, with a mean by default.
- Assigning a column on a slice gives `SettingWithCopyWarning` in pandas < 3. Under pandas 3 copy-on-write the slice is a copy, and the change does not reach the original.
