---
name: trace-and-review
description: Trace and debug R or Python data transformations step by step. Use when reviewing an analysis script, investigating unexpected results, or adding compact runtime diagnostics and checks to dplyr, data.table, base R, Bioconductor, pandas or Polars pipelines.
---

# Trace and review data transformations

Observe what the script does. For each meaningful transformation, design a small diagnostic that makes its behavior visible. Run the script, inspect the evidence in execution order and investigate surprises.

Leave tracing and checks in the project and fix confirmed code bugs by default. For read-only requests, work in isolation and report suggested fixes. If you cannot run safely, identify the unobserved steps and label any hypotheses as such.

## Map the path and capture a baseline

1. Read the script. Follow inputs through the objects that feed the requested outputs, including transformations inside functions, chains and plots. Skip unrelated objects.
2. Check Git status. Before editing dirty or untracked scripts, preserve a separate copy outside input globs and tell the runner where. Never overwrite an earlier backup.
3. Check for destructive writes and external side effects. Preserve existing outputs. When feasible, run the original script and capture its outputs for comparison. Keep inputs, environment, arguments, working directory and random seed consistent across runs.

## Design the first trace

Read [transformation diagnostics](references/transformation-diagnostics.md) and the relevant stack references.

| Stack | Observe | Assert established requirements |
|---|---|---|
| dplyr/tidyr | [tidylog](references/tidylog.md) and targeted probes | [pointblank](references/pointblank-r.md) |
| data.table, base R, Bioconductor | [log_step](references/datatable-base-bioc.md) | [pointblank](references/pointblank-r.md), stopifnot |
| pandas, Polars | [log_step and log_join](references/python.md) | check or existing project validator |

For each step, ask **what small output would show whether this transformation did what I expect?**

- State the expectation in the label or an adjacent comment. Choose a measurement that would expose a plausible mistake. Include a few informative examples in the first run where useful. A frequency table, input/output pairs or group totals can say more than the first rows.
- Give each transformation a stable label like `[05] log2 CPM`. Keep the ID beside the source expression and reuse it across reruns. Qualify IDs with the script name in multi-file traces. Keep the tracking key separate. It identifies the data path for deltas, so reuse it across consecutive steps and start a fresh key for a new branch or independent iteration.
- Instrument the path in one pass. Split chains only where needed. Where tidylog already answers the question, add the step ID to the source comment and map the message by execution order. Add a labeled probe if the mapping is ambiguous.
- Observe before asserting. Use stopping checks only for established requirements. An unexpected distribution or a row count change is a reason to inspect the step.

## Install and switch tracing

Copy `scripts/log_step.R` or `scripts/log_step.py` once per project using its usual helper location and working directory. Reuse compatible copies. Check for local edits before updating an older helper. Mark added lines with `# trace:`.

Tracing defaults to on. **TRACE=0 disables every skill-added log, check and diagnostic computation.** Keep original project checks, validation arguments and confirmed fixes active in both modes. Put diagnostic computations inside the probe or guard them with TRACE, including any before-step snapshots.

```r
source("log_step.R")                                     # trace: defines TRACE
if (TRACE) library(pointblank)                           # trace: if needed, before project packages
# existing library calls
if (TRACE) library(tidylog, warn.conflicts = FALSE)       # trace: last, only for tidyverse
```

With conditional loading, guard entire standalone R checks with `if (TRACE)`. Inline pointblank checks with `active = TRACE` require pointblank loaded in both modes.

```python
from log_step import TRACE, check, log_join, log_step  # trace:
```

## Run, inspect, repeat

1. Stream stdout and stderr to the console and a fresh log per run. In Bash pick the matching command below. Use the project's actual invocation and a new filename on reruns. Check exit status before trusting outputs.
   ```bash
   set -o pipefail
   Rscript analysis.R 2>&1 | tee trace-01.log
   # or
   python -u analysis.py 2>&1 | tee trace-01.log
   ```
2. Read the trace sequentially. Compare every observed change with its expectation. Find the first step where a surprising value, missing key or change in multiplicity appears. Equal dimensions alone tell you nothing about changed values or order.
3. When evidence is insufficient, narrow the probe to the relevant transformation and rerun. Inspect only the needed columns, groups or affected cases. Avoid dumping tables. If execution stops, distinguish the failing operation from the last successful observation. Mark downstream steps unobserved.
4. Before repairs, compare original and instrumented outputs with tracing on and off where execution succeeds. Investigate instrumentation differences first. Compare deterministic results exactly. Justify tolerances for numerical variation.
5. After confirmed fixes, repeat the affected diagnostics and compare traced and disabled runs in fresh processes. Explain material differences from the original baseline. Mark unavailable comparisons.

## Handle failures immediately

- **Confirmed code bug.** Cite observed evidence and the intended behavior. Apply the smallest fix, mark it with `# fix:` and rerun the diagnostic that exposed it.
- **Faulty probe or assertion.** Correct it and explain why. Never weaken a check just to complete a run.
- **Data problem or decision needed.** Stop and ask the runner. Show the failing step, affected counts and representative examples. Explain what happened, what was expected and why, or what is unknown. Describe the effect of plausible choices. Keep the failing check and wait for an answer. No stand-ins, deduplication, silent exclusions or downstream runs. Record the decision and resume from the affected input.

## Report suspicious steps

Keep the full trace in the log. Report the scope actually executed and any gaps. For each finding give the step ID, current file and line, measured evidence, possible consequence and what remains uncertain. Separate confirmed fixes and rerun results from open questions. Include log paths, reproduction commands and `TRACE=0`.

If no issue surfaced, say which transformations were observed and what was checked. Limit conclusions to runtime evidence.
