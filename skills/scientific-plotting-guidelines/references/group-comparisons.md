# Group Comparisons

Read this for grouped continuous measurements, paired/repeated designs, or
statistical annotations. Choose the estimand and replication unit first.

## Independent groups

For moderate group sizes, combine observations with only the distribution
summary needed by the question.

```r
data(ToothGrowth)
ToothGrowth$dose <- factor(ToothGrowth$dose)

p_groups <- ggplot2::ggplot(
  ToothGrowth,
  ggplot2::aes(dose, len, fill = dose)
) +
  ggplot2::geom_violin(color = NA, alpha = 0.6, trim = FALSE) +
  ggplot2::geom_boxplot(
    width = 0.14, fill = "white", outlier.shape = NA
  ) +
  ggplot2::geom_point(
    position = ggplot2::position_jitter(
      width = 0.055, height = 0, seed = 20260827
    ),
    size = 1.4, alpha = 0.55, color = "grey20"
  ) +
  rxtras::scale_fill_science() +
  rxtras::theme_science() +
  ggplot2::labs(
    x = "Vitamin C dose (mg/day)",
    y = "Odontoblast length (arbitrary units)",
    caption = "Points are independent experimental units; n = 20 per dose."
  ) +
  ggplot2::theme(legend.position = "none")

print(p_groups)
```

For sparse groups, omit the violin. For dense groups, use an ECDF, interval,
or disclosed sampled/rasterized context instead of unreadable points.

## Paired or repeated measurements

Connections encode the dependence; do not replace them with independent
group summaries.

```r
paired <- sleep
paired$group <- factor(paired$group, labels = c("Drug 1", "Drug 2"))

p_paired <- ggplot2::ggplot(
  paired,
  ggplot2::aes(group, extra, group = ID)
) +
  ggplot2::geom_line(color = "grey65", linewidth = 0.5) +
  ggplot2::geom_point(ggplot2::aes(color = group), size = 2.1) +
  rxtras::scale_color_science() +
  rxtras::theme_science() +
  ggplot2::labs(
    x = NULL, y = "Change in sleep duration (h)",
    caption = "Paired by subject; n = 10 subjects."
  ) +
  ggplot2::theme(legend.position = "none")

print(p_paired)
```

## Statistical annotations

Prefer a precomputed result table. For `stat_pvalue_manual()`, provide
`group1`, `group2`, `y.position`, and the selected label column such
as `p.adj`. Retain estimate, `conf.low`, and `conf.high` for the
caption, companion panel, or results table.

```text
p_groups +
  ggpubr::stat_pvalue_manual(
    results,
    label = "p.adj",
    xmin = "group1", xmax = "group2",
    y.position = "y.position"
  )
```

Do not choose or recompute a test inside the plotting recipe. State the
test, contrast plan, interval, replication unit, and multiplicity handling.

