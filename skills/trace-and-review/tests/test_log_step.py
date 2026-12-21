"""Run from the skill directory with python -m unittest discover -s tests."""
import math
import unittest
from unittest.mock import patch

import pandas as pd
import polars as pl

from scripts import log_step as t


class TraceTests(unittest.TestCase):
    def setUp(self):
        flag = patch.object(t, "TRACE", True)
        flag.start()
        self.addCleanup(flag.stop)
        t._seen.clear()
        self.x = pd.DataFrame({"k": [1, 2]})
        self.y = pd.DataFrame({"k": [2, 2, 3]})

    def test_log_step_preserves_input(self):
        original = self.x.copy()
        self.assertIs(t.log_step(self.x, "read"), self.x)
        self.assertTrue(self.x.equals(original))

    def test_log_step_column_and_row_deltas(self):
        t.log_step(self.x, "read", "x")
        t.log_step(self.y, "lookup", "y")
        with self.assertLogs(t.log) as logs:
            t.log_step(pd.DataFrame({"v": [None]}), "changed", "x")
        for field in ("rows -1", "+cols: v", "-cols: k", "NA cells: 1"):
            self.assertIn(field, logs.output[0])

    def compare_join(self, x, y, expected, **kw):
        native = x.merge(y, **kw) if hasattr(x, "merge") else x.join(y, **kw)
        with self.assertLogs(t.log) as logs:
            result = t.log_join(x, y, "join", **kw)
        self.assertTrue(result.equals(native))
        self.assertIn(expected, logs.output[0])

    def test_pandas_index_join_counts(self):
        x = self.x.set_axis(["A", "B"])
        y = self.x.set_axis(["B", "C"])
        for right in (y, y.rename(columns={"k": "z"})):
            self.compare_join(x, right, "left 1, only in right 1, matched 1",
                              left_index=True, right_index=True, how="left")

    def test_composite_and_different_join_keys(self):
        for frame in (pd.DataFrame, pl.DataFrame):
            x = frame({"a": [1, 1], "b": [1, 2]})
            y = frame({"c": [1, 1], "d": [1, 3]})
            self.compare_join(x, y, "left 1, only in right 1, matched 1",
                              left_on=["a", "b"], right_on=["c", "d"])

    def test_duplicate_and_unmatched_keys(self):
        self.compare_join(self.x, self.y, "left 1, only in right 1, matched 2", on="k")
        self.compare_join(self.x, self.y, "match counts unavailable", how="cross")

    def test_polars_null_matching(self):
        x = pl.DataFrame({"k": [1, None]})
        self.compare_join(x, x, "left 1, only in right 1, matched 1", on="k")
        self.compare_join(x, x, "left 0, only in right 0, matched 2", on="k", nulls_equal=True)

    def test_polars_nan_reporting(self):
        x = pl.DataFrame({"v": [float("nan"), None], "g": ["a", "b"]})
        with self.assertLogs(t.log) as logs:
            self.assertIs(t.log_step(x, "read"), x)
        self.assertIn("null cells: 1 | NaN cells: 1", logs.output[0])

    def test_trace_disabled(self):
        with patch.object(t, "TRACE", False), self.assertNoLogs(t.log), \
                patch.object(t, "_match_counts", side_effect=AssertionError):
            self.assertIs(t.log_step(self.x, "read"), self.x)
            self.assertIs(t.check(self.x, lambda v: self.fail()), self.x)
            t.log_join(self.x, self.y, "join", on="k")
            self.assertFalse(t._seen)

    def test_skill_join_validation_disabled(self):
        with self.assertRaises(pd.errors.MergeError):
            t.log_join(self.x, self.y, "join", on="k", trace_validate="m:1")
        with patch.object(t, "TRACE", False):
            result = t.log_join(self.x, self.y, "join", on="k", trace_validate="m:1")
            self.assertTrue(result.equals(self.x.merge(self.y, on="k")))

    def test_existing_join_validation_preserved(self):
        for enabled in (False, True):
            with patch.object(t, "TRACE", enabled), self.assertRaises(pd.errors.MergeError):
                t.log_join(self.x, self.y, "join", on="k", validate="m:1", trace_validate="m:m")

    def test_pointblank_pass_and_failure(self):
        self.assertIs(t.check(self.x, lambda v: v.rows_distinct("k")), self.x)
        with self.assertRaises(AssertionError):
            t.check(self.y, lambda v: v.rows_distinct("k"))

    def test_probe_scalar_metrics(self):
        with self.assertLogs(t.log) as logs:
            t.log_step(self.x, "[01] read", probe=lambda d: {"total": d["k"].sum()})
        self.assertIn("[01] read", logs.output[0])
        self.assertIn("total=3", logs.output[0])

    def test_probe_example_table(self):
        for frame in (pd.DataFrame, pl.DataFrame):
            x = frame({"before": [0, 4], "after": [float("-inf"), 2.0]})
            with self.assertLogs(t.log) as logs:
                t.log_step(x, "log2", probe=lambda d: {"pairs": d, "empty": d.head(0)})
            self.assertRegex(logs.output[0], r"before +after\n +0 +-inf")
            self.assertIn("empty: empty (0 x 2)", logs.output[0])

    def test_probe_whitespace(self):
        x = pd.DataFrame({"before": [" a  b ", "a\tb\nc", ""]})
        with self.assertLogs(t.log) as logs:
            t.log_step(x, "clean", probe=lambda d: {"examples": d})
        self.assertIn('" a  b "', logs.output[0])
        self.assertIn(r"a\tb\nc", logs.output[0])
        self.assertIn('""', logs.output[0])

    def test_probe_output_truncation(self):
        for frame in (pd.DataFrame, pl.DataFrame):
            x = frame({f"col{i}": ["z" * 100] * 5 + ["hidden"] for i in range(8)})
            t.log_step(frame({"old": [1]}), "before")
            with self.assertLogs(t.log) as logs:
                t.log_step(x, "wide", probe=lambda d: {"preview": d})
            msg = logs.output[0]
            self.assertIn("truncated from 6 x 8", msg)
            self.assertIn("... (+2)", msg)
            self.assertNotRegex(msg, "hidden|col6|z{33}")
            self.assertEqual(len(msg.splitlines()), 8)

    def test_probe_preserves_input(self):
        original = self.x.copy()
        result = t.log_step(self.x, "read", probe=lambda d: {"preview": d})
        self.assertIs(result, self.x)
        self.assertTrue(result.equals(original))

    def test_probe_disabled_no_evaluation(self):
        def forbidden(_):
            self.fail("probe executed")
        with patch.object(t, "TRACE", False), self.assertNoLogs(t.log):
            self.assertIs(t.log_step(self.x, "read", probe=forbidden), self.x)
            t.log_join(self.x, self.y, "join", on="k", probe=forbidden)

    def test_join_probe(self):
        with self.assertLogs(t.log) as logs:
            t.log_join(self.x, self.y, "join", on="k", probe=lambda d: {"sum": d["k"].sum()})
        self.assertIn("matched 2", logs.output[0])
        self.assertIn("sum=4", logs.output[1])

    def test_probe_group_summary_and_same_shape_transformation(self):
        x = pd.DataFrame({"id": [3, 2, 1, 0], "v": [8, 0, 2, -1]})
        labels = pd.DataFrame({"id": [1, 2, 3, 3], "group": ["A", "A", "B", "B"]})
        with self.assertLogs(t.log) as logs:
            x = t.log_step(x[x.v >= 0], "[01] filter", "x")
            x = t.log_join(x, labels, "[02] join", "x", on="id", how="left")
            x["v"] = x.v / x.groupby("group").v.transform("sum")
            t.log_step(x, "[03] normalize", "x", probe=lambda d: {
                "totals": d.groupby("group", as_index=False).v.sum()})
            x = x.sort_values("id")
            t.log_step(x, "[04] sort", "x", probe=lambda d: {"first_id": d.id.iloc[0]})
            x["v"] = x.v.map(lambda v: math.log2(v) if v else -math.inf)
            t.log_step(x, "[05] log2", "x", probe=lambda d: {"neg_inf": (d.v == -math.inf).sum()})
        self.assertIn("rows +1", logs.output[2])
        self.assertRegex(logs.output[3], r"A +1.0\n +B +1.0")
        self.assertIn("first_id=1", logs.output[4])
        self.assertIn("rows +0 | neg_inf=1", logs.output[5])
