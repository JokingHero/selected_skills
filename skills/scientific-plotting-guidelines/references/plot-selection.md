# Plot Selection

Choose a plot from the scientific question, estimand, dependence structure,
sample size, and output medium. Data type alone is insufficient.

| Question | Useful default | Main check |
|---|---|---|
| How much per category? | Ordered dot or bar | Bars need a meaningful zero baseline |
| What is one distribution? | ECDF, histogram, density, or raw strip | Show bin/bandwidth sensitivity |
| How do continuous groups differ? | Raw points + suitable summary | Preserve replication and pairing |
| What is an estimate and uncertainty? | Point-range or forest plot | Name estimator and interval |
| How do parts compare? | Bars, dots, or compact composition bars | State denominator; avoid angle judgments |
| How are two continuous variables related? | Scatter + justified fit | Check grouping, overplotting, and nonlinearity |
| How did the same units change? | Slope, dumbbell, or change-score plot | Keep within-unit links |
| How does a value evolve over ordered x? | Points/lines + interval or trajectories | Do not imply observations between missing times |
| How do many matrix values compare? | Ordered heatmap | Share limits and state midpoint/normalization |
| How do multiple dimensions interact? | Facets, color, and focused panels | Preserve consistent scales and mappings |

## Amounts and counts

- Use an ordered dot plot when a common baseline is enough; it uses less ink
  than bars. Use bars when magnitude from zero or composition is important.
- Use `geom_bar()` for row counts and `geom_col()` for precomputed
  values. Label rates with their denominator or exposure.
- Grouped bars work for a small second categorical variable. When clusters
  become difficult to scan, use facets, a dot plot, or a heatmap.
- Stacked bars support totals and composition, but only the first segment
  shares a baseline. Use side-by-side bars or facets when every component
  needs precise comparison.
- Horizontal layouts usually beat rotated category labels.

## Distributions and group comparisons

### One distribution

- ECDFs are parameter-free and retain every observation.
- Histograms are countable but depend on bin origin and width. Try several
  defensible bin widths and record the selected one.
- Densities are useful for adequate sample sizes but depend on bandwidth
  and boundary behavior. Do not imply precision unsupported by the sample.
- Q-Q plots diagnose a proposed distribution; they are not general
  distribution summaries.

### Several groups

Start with raw observations when legible. Add only the summary needed for
the question:

- Small `n`: aligned points, dot plots, or jitter plus median/interval.
  Avoid violins whose smooth shape overstates sparse evidence.
- Moderate `n`: points plus boxplot, interval, or violin when distribution
  shape matters. A violin + narrow box + points is one option, not a
  universal default.
- Large `n`: box/violin, ECDF, ridgeline, quantile intervals, or sampled
  context. State sampling or aggregation.
- Unequal group sizes: display `n`; density normalization can otherwise
  hide the imbalance.
- Paired/repeated data: connect units or plot within-unit changes. Do not
  replace the paired design with independent group summaries.
- Hierarchical data: show cluster structure where possible and derive
  uncertainty from the correct replication level.

## Proportions and composition

- Prefer aligned bars or dots for comparing proportions. State numerator,
  denominator, and whether intervals account for the sampling design.
- Use 100% stacked bars for composition across conditions when the whole is
  meaningful and segment count is modest.
- A waffle can communicate integer “x of n” counts, but rounding continuous
  percentages into tiles introduces error and area remains a less precise
  encoding than position.
- Pie and donut charts are rarely the best scientific comparison because
  angles and unaligned arc lengths are hard to compare. A single dominant
  share may be recognizable, but an aligned alternative remains easier to
  quantify.
- For nested or flow structure, use an appropriate hierarchy or flow plot
  only when that structure is the question; do not add it for decoration.

## Relationships and overplotting

- Scatterplots show two continuous variables. Add transparency and small
  marks before adding more aesthetics.
- For dense data, progress from transparency to hex/bin counts, contours,
  or rasterized density. Use a sequential rxtras scale and label the count
  transformation.
- Map a third variable to color only when its semantics fit the scale.
  Faceting is often clearer than combining color, size, shape, and alpha.
- For measurements in the same units, include an identity line when
  agreement matters. Use a Bland-Altman plot when differences across the
  measurement range are the estimand.
- A pooled fit can reverse subgroup relationships. Inspect plausible groups
  and preserve the design before reporting one global trend.
- Use loess or other flexible smooths for exploration. For explanatory
  figures, plot the specified model and interval; state formula, fitting
  unit, and uncertainty.

## Ordered series, time, and dose

- Connect values only when x is ordered and the connection has scientific
  meaning. Add `group = <unit>` for repeated trajectories.
- Retain gaps for missing time points. An interpolation or model curve must
  be visually distinct and identified.
- For many units, show light trajectories plus a highlighted group or an
  analysis-derived interval. Do not let an aggregate hide heterogeneity.
- Dose-response figures usually need observed points plus a justified fitted
  curve and interval, rather than a polyline through means.
- Prefer aligned panels to unrelated dual axes for multiple outcomes.

## Matrices and multiple panels

- Order heatmap rows and columns by a meaningful sequence, clustering, or a
  prespecified hierarchy. Alphabetical order is appropriate only for lookup.
- Use sequential color for magnitude and diverging color only around a
  meaningful center. Keep color limits common across compared panels.
- Overlay a few easily separable groups; facet when overlap or legend lookup
  dominates. There is no universal group-count threshold.
- Use fixed facet scales for direct magnitude comparison. If free scales are
  necessary, make them obvious in axes and caption.
- Use projections, slices, or orthogonal views for true 3D structures;
  decorative perspective is not a substitute for an accurate encoding.

## Statistical annotation

A plot does not determine a test.

1. Establish the estimand, independent unit, dependence structure,
   distributional/model assumptions, planned contrasts, and multiplicity
   policy.
2. Prefer a precomputed tidy result table containing comparison, estimate,
   interval, and adjusted p-value.
3. Use `ggpubr::stat_pvalue_manual()` to display justified results.
   `stat_compare_means()` is acceptable only when its test and defaults
   have already been verified against the analysis plan.
4. Display effect size and uncertainty alongside inferential annotations.
   Remove brackets that do not support the question.

