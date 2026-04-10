# P-site Shifting

Detection and application of ribosomal P-site offsets.

## Source Files
- `R/shift_footprints.R` - Main shifting functions
- `R/shift_footprints_helpers.R` - Helper functions
- `R/coverage_helpers.R` - `windowPerReadLength()`

## Overview

Ribo-seq footprints need to be shifted to the P-site (peptidyl site) of the ribosome. ORFik uses:
1. Periodicity analysis (Fourier transform)
2. Change-point analysis around start/stop codons

## Main Functions

### detectRibosomeShifts()

Detect P-site offsets for each read length.

```r
detectRibosomeShifts(footprints, txdb, start = TRUE, stop = FALSE,
                     top_tx = 10L, minFiveUTR = 30L, minCDS = 150L,
                     minThreeUTR = if (stop) {30} else NULL,
                     txNames = filterTranscripts(txdb, minFiveUTR, minCDS, minThreeUTR),
                     firstN = 150L, tx = NULL,
                     min_reads = 1000, min_reads_TIS = 50,
                     accepted.lengths = 26:34, heatmap = FALSE,
                     must.be.periodic = TRUE, strict.fft = TRUE, verbose = FALSE)
```

**Arguments:**
- `footprints`: GAlignments or path to bam/ofst
- `txdb`: Transcript database
- `start`: Use start codons for detection
- `stop`: Use stop codons for detection
- `top_tx`: % top covered transcripts to use (default 10%)
- `minThreeUTR`: default conditional: `if (stop) 30 else NULL`
- `txNames`: character vector, subset of CDS names to use
- `tx`: GRangesList, custom transcripts (e.g. `extendLeaders(tx, 30)`)
- `min_reads`: Min total reads per length
- `min_reads_TIS`: Min reads in TIS region
- `accepted.lengths`: Read lengths to consider
- `must.be.periodic`: Require 3-nt periodicity
- `strict.fft`: Use FFT without noise filter (TRUE = stricter)

**Returns:** data.table with columns:
- `fraction`: Read length
- `offsets_start`: P-site offset

### shiftFootprints()

Apply shifts to footprints.

```r
shiftFootprints(footprints, shifts, sort = TRUE)
```

**Arguments:**
- `footprints`: GAlignments/GRanges
- `shifts`: data.frame from detectRibosomeShifts()
- `sort`: Sort output by position

**Returns:** GRanges with:
- Width 1 (P-site)
- `$size`: Original read length

### shiftFootprintsByExperiment()

Full pipeline: detect + shift + save.

```r
shiftFootprintsByExperiment(df,
    out.dir = pasteDir(libFolder(df), "/pshifted/"),
    start = TRUE, stop = FALSE, top_tx = 10L,
    minFiveUTR = 30L, minCDS = 150L,
    minThreeUTR = if (stop) {30} else NULL,
    firstN = 150L,
    # ... additional params, see ?shiftFootprintsByExperiment
    output_format = c("ofst", "wig"),
    BPPARAM = bpparam(), log = TRUE, shift.list = NULL)
```

**Key arguments beyond detectRibosomeShifts():**
- `out.dir`: Output directory for shifted files
- `output_format`: File formats to save (`"ofst"`, `"wig"`, `"bigWig"`, `"bed"`, `"bedo"`)
- `log`: Save parameter log and shift table as .rds
- `shift.list`: Pre-defined shifts list (named data.frames per library)

### windowPerReadLength()

Get coverage per read length around a region of interest. Source: `R/coverage_helpers.R`.

```r
windowPerReadLength(grl, tx = NULL, reads, pShifted = TRUE,
                    upstream = ifelse(!is.null(tx), ifelse(pShifted, 5, 20),
                                     min(ifelse(pShifted, 5, 20), 0)),
                    downstream = ifelse(pShifted, 20, 5),
                    acceptedLengths = NULL,
                    zeroPosition = upstream,
                    scoring = "transcriptNormalized",
                    weight = "score", drop.zero.dt = FALSE,
                    append.zeroes = FALSE)
```

**Arguments:**
- `grl`: GRangesList of regions (e.g. CDS)
- `tx`: GRangesList of transcripts (needed for upstream extension into leaders)
- `reads`: GRanges/GAlignments/covRleList of reads
- `pShifted`: Are reads p-shifted to width 1?
- `upstream`/`downstream`: Defaults are conditional on `pShifted` and `tx`
- `scoring`: One of `"transcriptNormalized"`, `"sum"`, `"zscore"`, `"mean"`, `"median"`, NULL, etc.

**Returns:** data.table with columns: `position`, `score`, `fraction` (read length). If scoring is NULL, also returns `genes` and `count`.

## Shift Management

### shifts_save()
Save shifts to file.

```r
shifts_save(shifts, folder)
```

**Arguments:**
- `shifts`: Named list of data.frames (names = file paths)
- `folder`: Directory to save `"shifting_table.rds"` into

### shifts_load()
Load saved shifts.

```r
shifts_load(df, path = file.path(libFolder(df), "pshifted", "shifting_table.rds"))
```

### template_shift_table()
Create manual shift template.

```r
template_shift_table(df, accepted.lengths = 26:34)
```

## Visualization

### shiftPlots()
Plot validation heatmaps/barplots.

```r
shiftPlots(df, output = NULL, title = "Ribo-seq",
           scoring = "transcriptNormalized",
           pShifted = TRUE,
           upstream = if (pShifted) 5 else 20,
           downstream = if (pShifted) 20 else 5,
           type = "bar", addFracPlot = TRUE,
           # ... additional params, see ?shiftPlots
           BPPARAM = bpparam())
```

**Key arguments:**
- `output`: Path to save plot, or `"auto"` for QC_STATS folder
- `type`: `"bar"` (faceted barplots) or `"heatmap"`
- `plot.ext`: `".pdf"` (default) or `".png"`

**Returns:** ggplot2 grob object

## Helper Functions *(internal)*

### isPeriodic() *(internal)*
Test 3-nt periodicity using Fourier transform.

```r
isPeriodic(x, info = NULL, verbose = FALSE, strict.fft = TRUE)
```

- `x`: Numeric coverage vector
- `info`: Read length for verbose output
- `strict.fft`: TRUE uses amplitude-based detection, FALSE uses spectral density

### changePointAnalysis() *(internal)*
Find P-site by change-point detection in sliding windows.

```r
changePointAnalysis(x, feature = "start", max.pos = 40L,
                    interval = seq.int(14L, 24L),
                    center.pos = 12, info = NULL, verbose = FALSE)
```

- `x`: Count-per-position vector (e.g. length 60, from -30 to +29)
- `feature`: `"start"` or `"stop"`

**Returns:** Single numeric offset (e.g. -12)

## Typical Workflow

```r
df <- read.experiment("my_ribo_exp")

# Auto-detect and shift
shiftFootprintsByExperiment(df)

# Or manual inspection
footprints <- fimport(filepath(df, "default")[1])
shifts <- detectRibosomeShifts(footprints, df, verbose = TRUE)
shifted <- shiftFootprints(footprints, shifts)
```

## Related Topics
- [periodicity.md](periodicity.md) - Periodicity analysis
- [../coverage/metacoverage.md](../coverage/metacoverage.md) - Meta-coverage plots
