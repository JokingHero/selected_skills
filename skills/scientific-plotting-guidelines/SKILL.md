---
name: scientific-plotting-guidelines
description: Design, implement, improve, debug, or critique static scientific figures in R with ggplot2 and required rxtras styling. Use for exploratory or explanatory scientific plots, ggplot2/ggpubr code, uncertainty and raw-data displays, multi-panel figures, accessible color choices, or general-purpose export. Not for base R graphics, Python, Plotly, interactive dashboards, or journal-compliance advice.
---

# Scientific Plotting Guidelines

Make the scientific comparison clear without hiding the data or its
limitations. Use ggplot2 for the grammar and explicit rxtras components
for styling and color.

## Dependency rule

Every figure created or materially restyled by this skill must use
`rxtras` >= 0.1.7. Check without attaching it:

```r
if (!requireNamespace("rxtras", quietly = TRUE) ||
    utils::packageVersion("rxtras") < "0.1.7") {
  stop("rxtras >= 0.1.7 is required; ask before installing or upgrading it")
}
```

Do not install packages without the user's authorization. Do not silently
substitute another theme or palette. Prefer `rxtras::` calls over
attaching rxtras: attachment changes ggplot2's global default theme and
scales, including the default continuous scale.

## Decide before coding

Infer what is already clear from the data, code, and request. Ask only for
missing information that would change the figure.

1. Define the question, audience, and output medium. An exploratory plot
   may expose several patterns; an explanatory figure should emphasize one
   primary comparison.
2. Identify the estimand, variables and units, observation and replication
   units, sample size, and any pairing, repeated measures, hierarchy, or
   weighting.
3. Identify missing, censored, excluded, zero, and transformed values.
   Never silently convert or discard them.
4. Choose the most accurate practical encoding. Position on a common scale
   usually beats length, area, angle, or color.
5. Layer context first, observations next, summaries or fitted values after
   them, and annotations last. Preserve raw observations when they remain
   legible; use honest binning, aggregation, or rasterization when they do
   not.
6. Use color only for data or intentional emphasis. Match qualitative,
   sequential, or diverging scales to the variable semantics and add a
   non-color cue when distinctions matter.

## Reference router

Read only what the current task needs:

- Choosing or changing a plot type: [plot-selection.md](references/plot-selection.md).
- Auditing integrity, uncertainty, accessibility, or export:
  [design-principles.md](references/design-principles.md).
- Authoring, refactoring, or debugging plot code:
  [rxtras-implementation.md](references/rxtras-implementation.md).
- Grouped, paired, repeated, or statistically annotated data:
  [group-comparisons.md](references/group-comparisons.md).
- Relationships, dense data, labels, heatmaps, or multi-panel layout:
  [relationships-layouts.md](references/relationships-layouts.md).
- Provenance review only: [sources.md](references/sources.md).

Do not load every reference unless auditing the whole skill.

## Implementation rules

- Build with `ggplot2`; use `ggpubr`, `ggrepel`, `rstatix`, and `patchwork`
  only when their specific behavior is useful.
- Include `rxtras::theme_science()` once, before any final task-specific
  `theme()` overrides.
- Choose the rxtras scale explicitly: discrete categories use
  `scale_color_science()` / `scale_fill_science()`; ordered magnitude uses
  the `_seq()` variants; signed deviation around a meaningful center uses
  the `_div()` variants with that center stated.
- Treat rxtras palettes as starting points, not accessibility guarantees.
  Keep categories few, preserve group-to-color mappings across panels, and
  use shape, linetype, direct labels, or facets when needed.
- Do not select a statistical test because a geom makes it convenient.
  Respect the design and analysis plan. Prefer effect estimates and named
  intervals; annotate p-values only for a justified analysis, with test and
  multiplicity handling identified.
- Set units and human-readable labels. Record transformations, smoothing,
  binning, and uncertainty definitions in the axis text or caption.
- Avoid deceptive perspective, ornamental 3D, rainbow scales, unrelated
  dual axes, truncated magnitude bars, and summaries that conceal the
  relevant distribution. Use exceptions only when the scientific meaning
  requires them and explain the encoding.

## Completion checks

Apply only checks relevant to the requested deliverable:

- Build and `print()` every figure; resolve errors and unexpected warnings.
- Confirm grouping, ordering, scale type, limits, units, and legend labels.
- Confirm missingness, dependence, transformations, estimator, interval,
  and replication unit are represented or disclosed where relevant.
- Inspect dense plots at their intended rendered size; check clipping,
  contrast, labels, and whether observations remain distinguishable.
- For delivered files, use explicit physical dimensions and format, then
  verify that each file exists, is nonempty, and visually matches the plot.
  `rxtras::as.pngpdf()` is a convenience wrapper, not a compliance check.
