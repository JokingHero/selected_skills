# Relationships and Layouts

Read this for continuous relationships, dense observations, direct labels,
heatmaps, or composed figures.

## Relationship with selective labels

```r
cars <- mtcars
cars$model <- rownames(cars)
cars$cyl <- factor(cars$cyl)

p_relationship <- ggplot2::ggplot(cars, ggplot2::aes(wt, mpg)) +
  ggplot2::geom_point(
    ggplot2::aes(color = cyl, shape = cyl),
    size = 2.6, alpha = 0.85
  ) +
  ggplot2::geom_smooth(
    ggplot2::aes(color = cyl),
    method = "lm", formula = y ~ x, se = TRUE, alpha = 0.12
  ) +
  ggrepel::geom_text_repel(
    ggplot2::aes(label = ifelse(hp > 200 | mpg > 30, model, "")),
    seed = 20260827, size = 3, show.legend = FALSE
  ) +
  rxtras::scale_color_science(name = "Cylinders") +
  ggplot2::scale_shape_discrete(name = "Cylinders") +
  rxtras::theme_science() +
  ggplot2::labs(
    x = "Weight (1000 lb)",
    y = "Fuel economy (miles/US gallon)",
    caption = "Illustrative separate linear fits by cylinder group."
  )

print(p_relationship)
```

Use a stated publication model rather than an exploratory smooth. For dense
data, progress from small transparent marks to hex/bin counts, contours, or
rasterized density. Pair counts with `scale_fill_science_seq()` and label
any count transform.

For ordered series, set `group = <unit>`, retain gaps at missing times, and
label selected series at their endpoints rather than every observation.

## Diverging matrix

A correlation matrix has a meaningful zero center and fixed range.

```r
corr <- stats::cor(mtcars[, 1:8])
matrix_data <- as.data.frame(as.table(corr))

p_heatmap <- ggplot2::ggplot(
  matrix_data,
  ggplot2::aes(Var1, Var2, fill = Freq)
) +
  ggplot2::geom_tile() +
  rxtras::scale_fill_science_div(
    midpoint = 0, limits = c(-1, 1), na.value = "grey70"
  ) +
  ggplot2::coord_equal() +
  rxtras::theme_science(base_size = 11) +
  ggplot2::labs(x = NULL, y = NULL, fill = "Pearson r") +
  ggplot2::theme(
    axis.text.x = ggplot2::element_text(angle = 45, hjust = 1)
  )

print(p_heatmap)
```

Use common limits across compared matrices. Reorder rows and columns by a
meaningful sequence or prespecified clustering when lookup is not the goal.

## Multi-panel composition

Build each panel independently, preserve semantic mappings, then compose:

```text
patchwork::wrap_plots(
  p1 + ggplot2::theme(legend.position = "bottom"),
  p2 + ggplot2::theme(legend.position = "none"),
  nrow = 1
) +
  patchwork::plot_annotation(tag_levels = "A")
```

Use `plot_layout(guides = "collect")` only when guides are identical;
different glyphs do not merge. Use shared scales for direct comparison.
Free scales require visible axes and an explicit reason.
