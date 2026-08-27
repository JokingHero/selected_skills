# rxtras Implementation

Read this only when writing, refactoring, or debugging plot code. The
dependency and no-install rules live in `SKILL.md`.

## Minimal pattern

Use explicit namespaces so rxtras does not change global ggplot2 defaults.

```r
cars <- mtcars
cars$cyl <- factor(cars$cyl)

p_basic <- ggplot2::ggplot(
  cars,
  ggplot2::aes(wt, mpg, color = cyl, shape = cyl)
) +
  ggplot2::geom_point(size = 2.5, alpha = 0.8) +
  rxtras::scale_color_science(name = "Cylinders") +
  ggplot2::scale_shape_discrete(name = "Cylinders") +
  rxtras::theme_science() +
  ggplot2::labs(
    x = "Weight (1000 lb)",
    y = "Fuel economy (miles/US gallon)"
  )

print(p_basic)
```

Apply `rxtras::theme_science()` before final task-specific `theme()`
overrides. Choose discrete, `_seq()`, or `_div()` color/fill scales from
the variable semantics; a diverging scale needs a stated midpoint.

## High-risk code checks

- Variables belong inside `aes()`; fixed values belong outside.
- Use bare columns inside `aes()`, not `data$column`.
- Set `group = <unit>` for trajectories when mapped discrete aesthetics
  do not already define the grouping.
- Use `position_jitter(seed = ...)` for reproducible point placement.
- Use `coord_cartesian()` to zoom; scale limits remove data before stats.
- Create and label transformed variables explicitly when the transform or
  zero/negative policy affects interpretation.

## Export

`as.pngpdf()` is convenient only when both formats are wanted:

```text
rxtras::as.pngpdf(
  output_stem, plot = p,
  width = 160, height = 105, units = "mm", dpi = 400
)
```

Always supply the plot and physical dimensions. Use
`ggplot2::ggsave()` directly when device, font, background, compression,
or single-format control matters. Verify delivered files after export.

