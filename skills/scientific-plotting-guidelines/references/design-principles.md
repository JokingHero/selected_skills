# Design and Scientific Integrity

Use these rules after the scientific question and data structure are
understood. They are strong defaults, not substitutes for domain knowledge.

## Preserve the evidence

- Keep plotting transformations explicit and reproducible. Do not alter,
  omit, or highlight observations merely to strengthen the desired story.
- Distinguish the observation unit from the independent replication unit.
  Technical replicates, repeated measurements, fields within one sample, or
  cells within one subject do not automatically increase biological `n`.
- Preserve pairing, nesting, weights, exposure times, and repeated measures
  in the plot. A pooled display can hide the design or create
  pseudoreplication.
- State exclusions, normalization, aggregation, binning, smoothing, and
  transformations when they affect interpretation.
- Distinguish missing, censored, below-detection, excluded, and structural
  zeros. Show missingness explicitly when its location or amount matters;
  otherwise disclose it in the caption or methods. Never silently turn it
  into zero or connect a line across it.

## Encodings, baselines, and scales

Position on a common scale is usually the most accurate encoding, followed
by length. Angle, area, volume, and color support coarser comparisons.

- Bars and filled areas normally start at zero because their length or area
  carries the value. A scientifically meaningful nonzero reference is
  acceptable only when the display clearly encodes deviation from that
  reference.
- Points and lines may use nonzero limits because they encode position.
  Show enough context and disclose an axis break or narrow range when it
  could exaggerate a small effect.
- Use `coord_cartesian()` for visual zoom. Scale limits remove data before
  statistical transformations and can refit summaries or models.
- Use log scales for positive multiplicative data spanning orders of
  magnitude. Label the base and state how zeros and negative values were
  handled. Equal distances then represent ratios, not differences.
- Scale bubbles with `scale_size_area()`; mapping magnitude to radius
  squares the perceived difference.
- Prefer aligned panels to unrelated dual axes. A secondary axis is safe
  for another labeling of the same quantity through a declared monotonic
  transformation; do not tune independent ranges to manufacture visual
  correlation.
- Avoid decorative perspective and 3D bars, pies, or surfaces. For genuinely
  spatial 3D measurements, use orthogonal views, slices, projections, or
  small multiples with scale and orientation cues.

Order discrete axes by effect, frequency, or a meaningful progression such
as time, dose, or severity. Alphabetical order is useful only when lookup is
the task. Use horizontal layouts for long labels.

## Observations, summaries, and uncertainty

- Show observations when they remain legible and ethically appropriate.
  With dense data, use bins, contours, rasterization, sampled context, or a
  summary that preserves the relevant distribution; disclose the choice.
- Do not use a violin for very small groups: kernel shape then reflects
  bandwidth more than evidence. Raw points plus a median/interval or a
  compact boxplot is usually clearer.
- Avoid mean-bar-plus-error-bar displays for continuous measurements when
  they conceal sample size and distribution. Points with intervals or raw
  observations plus a summary are usually more informative.
- Name every interval precisely: SD, SE, parametric CI, bootstrap CI,
  percentile interval, or posterior interval. State its level, estimator,
  `n`, and replication unit.
- Preserve paired or repeated observations with connecting lines, subject
  trajectories, within-unit changes, or model estimates that honor the
  dependence.
- Significance stars are not uncertainty or effect size. Show the estimate
  and interval; add a p-value only for a reported, design-appropriate
  analysis with multiplicity handling identified.
- Record histogram bin width, density bandwidth, smoothing method, and model
  formula when conclusions depend on them. Explore sensitivity rather than
  choosing the setting that produces the preferred picture.

## Color

Choose a scale from variable meaning:

- **Qualitative:** `rxtras::scale_color_science()` or
  `scale_fill_science()` for unordered groups.
- **Sequential:** the `_seq()` variants for ordered magnitude.
- **Diverging:** the `_div()` variants only for deviation around a
  scientifically meaningful midpoint. State the midpoint and use common
  limits across compared panels.
- **Cyclic:** rxtras has no dedicated cyclic scale; do not force a
  sequential or diverging scale onto phase or direction. If such a plot is
  required, explain the limitation and ask before using a custom scale.

The rxtras palettes are useful defaults, not accessibility certifications:

- `adj_colorblind` contains 10 colors and is the categorical default, but
  several colors have weak contrast on white and not every pair separates
  in grayscale. Prefer fewer categories and redundant shape, linetype,
  direct labels, or facets.
- `pastel` contains 10 light colors. Reserve it for large filled areas
  with outlines or direct labels; it is unsuitable for thin marks on white.
- `resurrect` contains 64 colors, including white and many close pairs.
  Do not use it as a default solution for dozens of scientific groups.
  Reconsider grouping, ordering, highlighting, or faceting first.
- Sequential rxtras scales begin at white. Check whether low-valued points
  or lines disappear against the panel background.
- Give missing values an explicit neutral color when the geom can display
  them, and label that state. Keep out-of-range values distinct from
  missing values.

Use color for one job. Preserve the same group-to-color mapping throughout
a figure. Highlight with neutral context plus one accent instead of giving
every mark a decorative color.

## Labels, annotation, and layout

- Use human-readable labels with units; never expose raw analysis column
  names as final axis titles.
- In explanatory figures, titles or captions state the primary finding.
  Manuscript figures may omit panel titles when the caption carries that
  role. Exploratory figures can use descriptive titles.
- Direct labels with ggrepel often beat a distant legend. Label selected
  endpoints or important observations, not every point.
- Keep labels inside or deliberately expand plot margins; inspect ggrepel
  output at final size because label placement changes with device size.
- Use facets or patchwork for related panels. Shared scales and one legend
  support comparison; free scales require an explicit reason.
- Keep color, linetype, units, panel tags, and group order consistent across
  panels. One panel may answer one sub-question while the complete figure
  supports one coherent analysis.
- `rxtras::theme_science()` is the base style, not a reason to retain every
  default gridline or box. Override only what improves the specific figure.

## General export

This skill does not determine journal compliance. Export for the known
medium and preserve a reproducible plot object.

- Set width, height, and units explicitly. Judge type size, line width,
  labels, legends, and annotations at the delivered physical size.
- Prefer PDF or SVG for lines and text when the destination accepts vector
  output. Dense rasterized layers inside a vector file still depend on DPI.
- For raster output, required pixels equal final inches times target DPI.
  Changing DPI metadata or upsampling does not add information.
- Use an opaque background unless transparency is intentional. Check fonts,
  clipping, embedded raster quality, and file size after export.
- `rxtras::as.pngpdf()` writes both PNG and PDF with fixed arguments and
  may overwrite existing paths through `ggsave()`. Supply explicit
  dimensions; use `ggplot2::ggsave()` directly when device, font,
  background, or format controls are needed.

