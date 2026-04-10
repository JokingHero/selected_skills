# QC Pipeline

Quality control for NGS experiments.

## Source Files
- `R/report.R` - Main QC functions
- `R/report_helpers.R` - QC utilities
- `R/report_plots.R` - QC plots
- `R/SummarizedExperiment_helpers.R` - Count tables

## Main Functions

### QCreport() / ORFikQC()
Run full QC pipeline. ORFikQC is an alias for QCreport.

```r
QCreport(df, out.dir = resFolder(df),
         plot.ext = ".pdf", create.ofst = TRUE,
         force.remake.count.tables = FALSE,
         complex.correlation.plots = TRUE,
         # ... additional params, see ?QCreport
         BPPARAM = bpparam())
```

**Arguments:**
- `df`: ORFik experiment object
- `out.dir`: Output directory, default resFolder(df)
- `plot.ext`: ".pdf" or ".png"
- `create.ofst`: Convert to fast .ofst format (default TRUE)
- `force.remake.count.tables`: Remake existing count tables (default FALSE)
- `complex.correlation.plots`: Include heavy correlation plots (default TRUE)

**Generates:**
- STATS.csv with alignment feature statistics
- Correlation plots
- PCA plots
- Meta coverage plots
- Count tables (SummarizedExperiment per region)

**Returns:** invisible(NULL), objects saved to disc

### QCstats()
Load QC statistics from STATS.csv.

```r
QCstats(df, path = file.path(QCfolder(df), "STATS.csv"))
```

**Arguments:**
- `df`: ORFik experiment
- `path`: Path to STATS.csv file

**Returns:** data.table with:
- Read counts (Raw, Trimmed, Aligned)
- mRNA/ncRNA/Intron/Intergenic overlap counts
- Region ratios (CDS/mRNA, CDS/leader)
- Read length distribution summary

### QCstats.plot()
Plot QC statistics.

```r
QCstats.plot(stats, output.dir = NULL, plot.ext = ".pdf",
             as_gg_list = FALSE)
```

**Arguments:**
- `stats`: ORFik experiment object or path to QC folder with STATS.csv
- `output.dir`: NULL (no save) or path to save plot
- `plot.ext`: ".pdf", ".png", or ".jpg"
- `as_gg_list`: Return list of ggplot objects instead of grob

## Ribo-seq QC

### RiboQC.plot()
Ribo-seq specific QC combining frame distribution, alignment stats, biotype and mRNA localization.

```r
RiboQC.plot(df, output.dir = QCfolder(df),
            width = 6.6, height = 4.5, plot.ext = ".pdf",
            type = "pshifted", weight = "score",
            # ... additional params, see ?RiboQC.plot
            BPPARAM = BiocParallel::SerialParam(progressbar = TRUE))
```

**Arguments:**
- `df`: ORFik experiment
- `output.dir`: Directory to save plot, default QCfolder(df)
- `type`: Library type, default "pshifted"
- `weight`: Column for duplicates, default "score"
- `bar.position`: "dodge" or "stack" for frame bars

## Count Tables

### countTable()
Extract pre-created count tables from experiment.

```r
countTable(df, region = "mrna", type = "count",
           collapse = FALSE, count.folder = "default",
           # ... additional params, see ?countTable
           )
```

**Arguments:**
- `df`: ORFik experiment or path to count table folder
- `region`: "mrna", "leaders", "cds", or "trailers"
- `type`: "count" (raw), "summarized" (SummarizedExperiment), "deseq", "fpkm", "log2fpkm", "log10fpkm"
- `collapse`: FALSE, TRUE (collapse replicates), or "all" (merge everything)
- `count.folder`: "default" (QC_STATS), "pshifted", or custom folder name

**Returns:** data.table, SummarizedExperiment, or DESeq2 object depending on type

### countTable_regions()
Create count tables for multiple regions at once.

```r
countTable_regions(df, out.dir = libFolder(df),
                   longestPerGene = FALSE,
                   geneOrTxNames = "tx",
                   regions = c("mrna", "leaders", "cds", "trailers"),
                   type = "count", lib.type = "ofst",
                   weight = "score",
                   # ... additional params, see ?countTable_regions
                   BPPARAM = bpparam())
```

**Arguments:**
- `regions`: Character vector of regions, default c("mrna", "leaders", "cds", "trailers")
- `lib.type`: Input format, default "ofst"

**Returns:** list of data.tables, one per region

## Related Topics
- [reports.md](reports.md) - QC reports
- [../alignment/star.md](../alignment/star.md) - Alignment
