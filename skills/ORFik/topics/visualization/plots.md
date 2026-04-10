# Visualization

Plotting functions for NGS data.

## Source Files
- `R/general_plots.R` - General plots
- `R/report_plots.R` - Report plots (569 lines)
- `R/experiment_plots.R` - Experiment plots
- `R/coverage_plots.R` - Coverage plots
- `R/coverage_heatmaps.R` - Heatmaps (413 lines)
- `R/codon_usage.R` - Codon usage plots

## Coverage Plots

### transcriptWindow()
Metacoverage over transcript regions (5' UTR, CDS, 3' UTR).

```r
transcriptWindow(leaders, cds, trailers, df,
                 outdir = NULL,
                 scores = c("sum", "transcriptNormalized"),
                 allTogether = TRUE,
                 title = "Coverage metaplot",
                 wanted_window_size = 100,
                 # ... additional params, see ?transcriptWindow
                 BPPARAM = bpparam())
```

**Arguments:**
- `leaders`: GRangesList of 5' UTRs
- `cds`: GRangesList of CDS regions
- `trailers`: GRangesList of 3' UTRs
- `df`: ORFik experiment
- `outdir`: NULL (no save) or directory path
- `scores`: Scoring functions to apply
- `wanted_window_size`: Bin size, default 100

### coverageHeatMap()
Coverage heatmap (read length vs position).

```r
coverageHeatMap(coverage, output = NULL, scoring = "zscore",
                legendPos = "right", addFracPlot = FALSE,
                xlab = "Position relative to start site",
                ylab = "Protected fragment length",
                colors = "default", title = NULL,
                # ... additional params, see ?coverageHeatMap
                )
```

**Arguments:**
- `coverage`: data.table from windowPerReadLength
- `output`: NULL or file path to save
- `scoring`: default "zscore"
- `addFracPlot`: Add sum histogram on top (default FALSE)

### pSitePlot()
P-site distribution histogram around TIS.

```r
pSitePlot(hitMap, length = unique(hitMap$fraction),
          region = "start", output = NULL,
          type = "canonical CDS",
          scoring = "Averaged counts",
          forHeatmap = FALSE, title = "auto",
          facet = FALSE, frameSum = FALSE)
```

**Arguments:**
- `hitMap`: data.table from metaWindow (must have position, score/count, frame columns)
- `length`: Read length label
- `region`: "start" or "stop"
- `scoring`: Scoring description for y-axis label
- `facet`: Split by read length (default FALSE)
- `frameSum`: Add frame sum panel on right (default FALSE)

## QC Plots

### pcaPlot()
PCA plot from count table.

```r
pcaPlot(table, path = NULL,
        group = sub("_r[0-9]+$", "", colnames(table)),
        replicate = sub(".*_r([0-9]+)$", "\\1", colnames(table)),
        PCA_X = "PC1", PCA_Y = "PC2",
        title = "PCA analysis by CDS fpkm",
        # ... additional params, see ?pcaPlot
        return.data = FALSE)
```

**Arguments:**
- `table`: data.table of counts (e.g. from countTable)
- `path`: NULL or file path to save
- `group`: Character vector for color grouping
- `replicate`: Character vector for shape
- `return.data`: Return data.table with PCA values instead of plot

### pcaExperiment()
PCA analysis from ORFik experiment.

```r
pcaExperiment(df, output.dir = NULL,
              table = countTable(df, "cds", type = "fpkm"),
              title = "PCA analysis by CDS fpkm",
              # ... additional params, see ?pcaExperiment
              color.by.group = TRUE)
```

## Experiment Plots

### metaWindow()
Compute meta-coverage window over GRangesList regions.

```r
metaWindow(x, windows, scoring = "sum",
           withFrames = FALSE, zeroPosition = NULL,
           scaleTo = 100, fraction = NULL,
           weight = "score", drop.zero.dt = FALSE,
           # ... additional params, see ?metaWindow
           )
```

**Arguments:**
- `x`: Reads (GRanges, GAlignments, or covRleList)
- `windows`: GRangesList of regions to cover
- `scoring`: Scoring function (default "sum"), see ?coverageScorings
- `zeroPosition`: Numeric, where is position 0
- `scaleTo`: Scale all windows to this size (default 100)
- `weight`: Column for weights, default "score"

### windowPerReadLength()
Coverage per read length around a region.

```r
windowPerReadLength(grl, tx = NULL, reads,
                    pShifted = TRUE,
                    upstream = ifelse(!is.null(tx),
                      ifelse(pShifted, 5, 20), ...),
                    downstream = ifelse(pShifted, 20, 5),
                    acceptedLengths = NULL,
                    zeroPosition = upstream,
                    scoring = "transcriptNormalized",
                    weight = "score",
                    # ... additional params, see ?windowPerReadLength
                    )
```

**Arguments:**
- `grl`: GRangesList of ORFs/regions (e.g. CDS)
- `tx`: GRangesList of transcripts (NULL if not needed)
- `reads`: GRanges/GAlignments of reads
- `pShifted`: Are reads p-site shifted (default TRUE)
- `acceptedLengths`: NULL (all) or integer vector of read lengths
- `scoring`: default "transcriptNormalized"

## Feature Plots

### kozakHeatmap()
Kozak sequence context heatmap scored by translation rate.

```r
kozakHeatmap(seqs, rate, start = 1, stop = max(nchar(seqs)),
             center = ceiling((stop - start + 1)/2),
             min.observations = ">q1",
             skip.startCodon = FALSE,
             xlab = "TIS", type = "ribo-seq")
```

**Arguments:**
- `seqs`: Character vector of nucleotide sequences around TIS
- `rate`: Numeric vector of scores (e.g. Ribo-seq fpkm) per sequence
- `start`/`stop`: Subsequence range within seqs
- `skip.startCodon`: Remove start codon positions from plot

### codon_usage_plot()
Codon usage heatmap from codon_usage_exp() results.

```r
codon_usage_plot(res, score_column = res$relative_to_max_score,
                 ylab = "Ribo-seq library",
                 legend.position = "none",
                 limit = c(0, max(score_column)),
                 midpoint = max(limit / 2),
                 monospace_font = TRUE,
                 ignore_start_stop_codons = FALSE)
```

**Arguments:**
- `res`: data.table from codon_usage_exp()
- `score_column`: Numeric vector for fill color
- `monospace_font`: Use monospace font for codon labels (default TRUE)

## Heatmap Functions

### heatMapRegion()
Create coverage heatmaps for TIS/TSS/TTS/TES regions.

```r
heatMapRegion(df, region = "TIS", outdir = "default",
              scores = c("transcriptNormalized", "sum"),
              type = "ofst", cage = NULL, plot.ext = ".pdf",
              acceptedLengths = 21:75,
              upstream = c(50, 30), downstream = c(29, 69),
              # ... additional params, see ?heatMapRegion
              BPPARAM = BiocParallel::SerialParam())
```

**Arguments:**
- `df`: ORFik experiment
- `region`: "TIS", "TSS", "TTS", or "TES" (can be vector)
- `outdir`: "default" (QCfolder/heatmaps/) or custom path
- `scores`: Scoring functions to use
- `acceptedLengths`: Read lengths to include (default 21:75)

## Related Topics
- [../coverage/heatmaps.md](../coverage/heatmaps.md) - Heatmaps
- [../qc/overview.md](../qc/overview.md) - QC plots
