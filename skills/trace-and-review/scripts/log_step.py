"""Trace helpers from the trace-and-review skill. Works with pandas and polars DataFrames.

TRACE=0 (env var) turns logging and checks off.
    df.pipe(log_step, "drop ctrl", "dat")                # log shape change of object "dat"
    log_join(df, genes, "join genes", "dat", on="gene", how="left", trace_validate="m:1")
    df.pipe(check, lambda v: v.col_vals_not_null("id"))  # pointblank checks, raise on failure
"""

import logging
import os

TRACE = os.environ.get("TRACE", "1") != "0"

log = logging.getLogger("trace")
if TRACE and not log.handlers:
    _h = logging.StreamHandler()
    _h.setFormatter(logging.Formatter("%(message)s"))
    log.addHandler(_h)
    log.setLevel(logging.INFO)
    log.propagate = False

_seen = {}


def _short(value):
    text = str(value).replace("\n", r"\n").replace("\r", r"\r").replace("\t", r"\t")
    if not text or text != text.strip() or "  " in text:
        text = f'"{text}"'
    return text if len(text) <= 32 else text[:29] + "..."


def _columns(names):
    extra = f", ... (+{len(names) - 6})" if len(names) > 6 else ""
    return ", ".join(map(_short, names[:6])) + extra


def _format_probe(values):
    metrics, tables = [], []
    for name, value in values.items():
        name = _short(name)
        if not hasattr(value, "columns"):
            metrics.append(f"{name}={_short(value)}")
            continue
        rows, cols = value.shape
        if not rows or not cols:
            tables.append(f"{name}: empty ({rows} x {cols})")
            continue
        if hasattr(value, "iloc"):
            data = value.iloc[:5, :6].itertuples(index=False, name=None)
        else:
            data = value[:5, :6].rows()
        lines = [list(map(_short, value.columns[:6]))]
        lines.extend(list(map(_short, row)) for row in data)
        widths = [max(map(len, col)) for col in zip(*lines)]
        note = f" (truncated from {rows} x {cols})" if rows > 5 or cols > 6 else ""
        tables.append(f"{name}{note}:")
        for line in lines:
            tables.append("  ".join(v.ljust(w) for v, w in zip(line, widths)).rstrip())
    return "".join(" | " + m for m in metrics) + "".join("\n    " + t for t in tables)


def log_step(df, label, key=".", probe=None):
    """Log shape of df, with change since the last log_step() call with the same key.

    Optional read-only probe(df) returns a dict of scalars and example DataFrames.
    key names the object being tracked. Pass the variable name the chain builds,
    e.g. counts.pipe(log_step, "read", "dat").merge(...).pipe(log_step, "merge genes", "dat").
    All calls without a key share ".", so deltas then compare against unrelated frames.
    """
    if not TRACE:
        return df
    rows, ncol = df.shape
    cols = list(df.columns)
    msg = f"{label}: {rows:,} rows x {ncol} cols"
    prev = _seen.get(key)
    if prev is not None:
        dr = rows - prev[0]
        pct = f" ({100 * dr / prev[0]:+.0f}%)" if dr and prev[0] else ""
        msg += f" | rows {dr:+d}{pct}"
        added = [c for c in cols if c not in prev[1]]
        dropped = [c for c in prev[1] if c not in cols]
        if added:
            msg += " | +cols: " + _columns(added)
        if dropped:
            msg += " | -cols: " + _columns(dropped)
    if hasattr(df, "isna"):
        n_na = int(df.isna().sum().sum())
        if n_na:
            msg += f" | NA cells: {n_na}"
    else:
        nulls = sum(df.null_count().row(0))
        nans = sum(s.is_nan().sum() for s in df if s.dtype.is_float())
        if nulls:
            msg += f" | null cells: {nulls}"
        if nans:
            msg += f" | NaN cells: {nans}"
    if probe is not None:
        msg += _format_probe(probe(df))
    _seen[key] = (rows, cols)
    log.info(msg)
    return df


def log_join(left, right, label, key=".", *, trace_validate=None, probe=None, **kw):
    """Join like left.merge(right, **kw) (pandas) or left.join(right, **kw) (polars) and log
    tidylog-style match counts, then the shape change of the result vs left.
    Use trace_validate for new checks. Native validate applies in both modes.

        dat = log_join(counts, genes, "join genes", "dat", on="gene", how="left", trace_validate="m:1")
    """
    # Native validate= belongs to the project and always takes precedence.
    if TRACE and trace_validate is not None:
        kw.setdefault("validate", trace_validate)
    pandas = hasattr(left, "merge")
    out = left.merge(right, **kw) if pandas else left.join(right, **kw)
    if not TRACE:
        return out
    counts = _match_counts(left, right, pandas, kw)
    if counts is None:
        log.info(f"{label}: match counts unavailable")
    else:
        only_x, only_y, both = counts
        log.info(f"{label}: rows only in left {only_x:,}, only in right {only_y:,}, matched {both:,}")
    _seen[key] = (left.shape[0], list(left.columns))
    return log_step(out, label, key, probe=probe)


def _match_counts(left, right, pandas, kw):
    """Count unmatched input rows and matched pairs for equality joins."""
    if kw.get("how") == "cross" or not hasattr(right, "columns"):
        return None
    lk = kw.get("left_on", kw.get("on"))
    rk = kw.get("right_on", kw.get("on"))
    li, ri = kw.get("left_index", False), kw.get("right_index", False)
    if pandas and lk is None and rk is None and not (li or ri):
        lk = rk = [c for c in left.columns if c in right.columns]
    keys = []
    for frame, key, index in ((left, lk, li), (right, rk, ri)):
        if index:
            keys.append([])
            continue
        cols = list(key) if isinstance(key, (list, tuple)) else [key]
        if not all(isinstance(c, str) and c in frame.columns for c in cols):
            return None
        keys.append(cols)
    lk, rk = keys
    if pandas:
        if {"_merge", "_left_indicator", "_right_indicator"}.intersection(lk + rk):
            return None
        m = left[lk].merge(right[rk], left_on=lk or None, right_on=rk or None,
                           left_index=li, right_index=ri, how="outer", indicator=True)
        n = m["_merge"].value_counts()
        return n.get("left_only", 0), n.get("right_only", 0), n.get("both", 0)
    opts = {"nulls_equal": kw["nulls_equal"]} if "nulls_equal" in kw else {}
    x, y = left.select(lk), right.select(rk)
    return (x.join(y, left_on=lk, right_on=rk, how="anti", **opts).height,
            y.join(x, left_on=rk, right_on=lk, how="anti", **opts).height,
            x.join(y, left_on=lk, right_on=rk, how="inner", **opts).height)


def check(df, build, label=None):
    """Run pointblank checks on df and raise AssertionError on any failure.

    build gets a pointblank Validate object and returns it with steps added:
        df.pipe(check, lambda v: v.rows_distinct("id").col_vals_gt("n", 0))
    """
    if not TRACE:
        return df
    import pointblank as pb

    build(pb.Validate(df, label=label)).interrogate().assert_passing()
    return df
