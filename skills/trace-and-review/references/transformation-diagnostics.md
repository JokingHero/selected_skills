# Design a diagnostic for the transformation

Start with the operation. Write down what you expect to see, then choose a compact output that could contradict it. A useful probe can reveal behavior even when there is no agreed pass threshold.

## Pick the evidence

| Operation | Possible diagnostic |
|---|---|
| Read | Inferred types, missing counts and examples of parsed dates or identifiers |
| Filter | Removed fraction by group, missing predicates, values around the cutoff |
| Join | Matched pairs, unmatched input rows and a few keys with multiple matches |
| Mutation or custom function | Selected inputs beside their outputs and the number changed |
| Normalization | Denominator, raw total and normalized total per group |
| Mathematical operation | Finite range, zeros, missing values, NaNs, signed infinities and boundary cases |
| Group or aggregate | Group count, smallest and largest groups, one group's inputs and result |
| Pivot | Duplicate key combinations before, new columns and gaps after |
| Sort | Sequence of ordering keys around ties or before a positional operation |
| Deduplicate | Removed count and competing values for selected duplicate keys |
| String or type conversion | Original text next to parsed values and count of new missing values |
| Bioconductor subset | Retained dimensions and sample identities compared with metadata order |

These are choices. Use the cheapest measurement that answers the question. If a probe returns only the first few rows, label it as a preview. Count issues across the relevant data before selecting examples. Avoid exposing sensitive fields.

## Probe contract

Pass a read-only function to `log_step(..., probe=...)` or Python `log_join(..., probe=...)`. It receives the current result once when tracing is enabled. Return a named R list or Python dictionary containing scalar measurements and small example tables. Use data frames in both languages or matrices in R. Put relevant index or row names in explicit columns.

Each table shows at most five rows and six columns, with a truncation notice. Long cells are abbreviated. Select informative columns and cases yourself. Avoid returning vectors, Series or whole data objects as metrics. Keep probes deterministic and free of mutations, random draws and side effects.

## R example: did normalization use the intended grouping?

Suppose the script computes counts per million within each sample. A global denominator could produce plausible individual values. Inspect per-sample totals instead. Here `dt` is a data.table after normalization.

```r
log_step(dt, "[04] CPM by sample", "counts", probe = function(d) {
  totals <- d[, .(raw_sum = sum(count), cpm_sum = sum(cpm)), by = sample_id]
  # Expect totals near 1e6 for samples with a valid denominator.
  list(samples = nrow(totals), missing_totals = sum(is.na(totals$cpm_sum)),
       largest_deviations = head(totals[order(-abs(cpm_sum - 1e6))], 3))
})
```

If totals differ, check which rows contributed to the denominator and whether filtering happened before or after normalization. A later filter can legitimately reduce totals.

## Python example: what happened to zeros?

Suppose a pandas script keeps both `cpm` and `log_cpm`. Inspect the step immediately after the log and before subsequent replacement or filtering.

```python
def inspect_log(d):
    neg = d["log_cpm"] == float("-inf")
    return {
        "zeros": (d["cpm"] == 0).sum(),
        "negative_inf": neg.sum(),
        "missing": d["log_cpm"].isna().sum(),
        "smallest_inputs": d.nsmallest(3, "cpm")[["cpm", "log_cpm"]],
    }

log_step(dat, "[05] log2 CPM", "counts", probe=inspect_log)
```

Example output for three rows:

```text
[05] log2 CPM: 3 rows x 2 cols | zeros=1 | negative_inf=1 | missing=0
    smallest_inputs:
    cpm  log_cpm
    0    -inf
    4    2.0
    16   4.0
```

The example shows zero mapping to negative infinity. Equal counts alone would not establish that correspondence. To investigate further, count rows where both conditions hold and check what the next step does with them.

## When a step overwrites its inputs

If the input will disappear, capture only the necessary scalar counts or a few keyed values before the operation, behind TRACE. Copy selected values before by-reference edits. Compare by stable identity after sorting or filtering. Use position only when row order and membership are preserved. When identity is ambiguous, compare group summaries and report the limitation.
