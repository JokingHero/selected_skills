# Coverage Heatmaps

Heatmaps and meta-coverage visualizations.

## Source Files
- `R/coverage_heatmaps.R` - `coverageHeatMap()`, `heatMapRegion()`, `heatMapL()`, `heatMap_single()`
- `R/experiment_plots.R` - `transcriptWindow()`
- `R/coverage_helpers.R` - `coveragePerTiling()`, `metaWindow()`

## coverageHeatMap()
Create a ggplot heatmap from a pre-computed coverage data.table.

```r
coverageHeatMap(coverage, output = NULL, scoring = "zscore",
                legendPos = "right", addFracPlot = FALSE,
                # ... additional params, see ?coverageHeatMap
                )
```
**Arguments:**
- `coverage`: data.table from `windowPerReadLength()` with columns position, fraction, score
- `output`: file path to save plot, or NULL to return ggplot object
- `scoring`: scoring method used to create coverage (for legend label)
- `legendPos`: legend position ("right", "left", "top", "bottom", "none")
- `addFracPlot`: logical, add margin histogram on top

**Returns:** ggplot object (or NULL if output is set)

## heatMapRegion()
Simplified heatmap creation from an ORFik experiment. Handles loading of regions and libraries.

```r
heatMapRegion(df, region = "TIS", outdir = "default",
              scores = c("transcriptNormalized", "sum"),
              type = "ofst", cage = NULL,
              # ... additional params, see ?heatMapRegion
              )
```
**Arguments:**
- `df`: ORFik experiment object
- `region`: centering point(s): any of `c("TSS", "TIS", "TTS", "TES")`
- `outdir`: output directory, default saves to `QCfolder(df)/heatmaps/`
- `scores`: scoring function(s), e.g. `"transcriptNormalized"`, `"sum"`
- `type`: library type to load (`"ofst"`, `"pshifted"`, etc.)
- `cage`: optional CAGE data for TSS re-annotation

**Returns:** invisible(NULL), plots saved to disc

## heatMap_single()
Heatmap for a single library (called internally by `heatMapL()`).

```r
heatMap_single(region, tx, reads, outdir,
               scores = "sum", upstream, downstream,
               zeroPosition = upstream,
               # ... additional params, see ?heatMap_single
               )
```

## transcriptWindow()
Binned meta-coverage across leaders, CDS, and trailers. Source: `R/experiment_plots.R`.

```r
transcriptWindow(leaders, cds, trailers, df, outdir = NULL,
                 scores = c("sum", "transcriptNormalized"),
                 allTogether = TRUE,
                 # ... additional params, see ?transcriptWindow
                 )
```
**Arguments:**
- `leaders`, `cds`, `trailers`: GRangesLists of transcript regions
- `df`: ORFik experiment
- `outdir`: directory to save plots (NULL = no saving)
- `scores`: scoring function(s)

**Returns:** NULL, or ggplot object if `returnPlot` is TRUE

## Related Topics
- [overview.md](overview.md) - Coverage functions
- [covrle.md](covrle.md) - covRle class
