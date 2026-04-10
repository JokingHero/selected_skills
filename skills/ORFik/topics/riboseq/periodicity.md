# Periodicity Analysis

Analyzing 3-nucleotide periodicity in Ribo-seq data.

## Source Files
- `R/shift_footprints_helpers.R` - `isPeriodic()`, `ribo_fft()`, `ribo_fft_plot()`
- `R/report_helpers.R` - `orfFrameDistributions()`

## Overview

Ribo-seq reads should show 3-nt periodicity when aligned to coding regions, reflecting ribosome translocation by codons.

## Functions

### isPeriodic() *(internal)*
Test if coverage shows 3-nt periodicity using FFT + periodogram.

```r
isPeriodic(x, info = NULL, verbose = FALSE, strict.fft = TRUE)
```

**Arguments:**
- `x`: Numeric coverage vector per position
- `info`: Read length for verbose output
- `verbose`: Print FFT details
- `strict.fft`: TRUE uses amplitude (stricter), FALSE uses spectral density

**Returns:** logical (TRUE/FALSE)

**Algorithm:**
1. Apply Fast Fourier Transform (FFT)
2. Compute periodogram via `spec.pgram()`
3. Find dominant period: if `strict.fft`, use max amplitude; else use max spectral density
4. Return TRUE if dominant period is between 2.9 and 3.1

### ribo_fft()
Get periodogram data per read length. Works before and after p-shifting.

```r
ribo_fft(footprints, cds, read_lengths = 26:34, firstN = 150)
```

**Arguments:**
- `footprints`: GAlignments or GRanges of Ribo-seq reads
- `cds`: GRangesList of coding sequences (all must have width >= `firstN`)
- `read_lengths`: Integer vector, which read lengths to check
- `firstN`: How many bases downstream of start codon to use

**Returns:** data.table with columns:
- `read_length`: The read length
- `amplitude`: Spectral density values
- `periods`: Period values (look for peak at 3)

### ribo_fft_plot()
Plot periodogram from `ribo_fft()` output.

```r
ribo_fft_plot(fft_dt, period_window = c(0, 6))
```

**Arguments:**
- `fft_dt`: data.table output from `ribo_fft()`
- `period_window`: x-axis limits for plot

**Returns:** ggplot object, faceted line plot by read length

**Example:**
```r
df <- ORFik.template.experiment()
cds <- loadRegion(df, "cds", names.keep = filterTranscripts(df))
df <- df[df$libtype == "RFP", ]
footprints <- fimport(filepath(df[1,], "default"))
fft_dt <- ribo_fft(footprints, cds)
ribo_fft_plot(fft_dt)
```

## Quality Metrics

### orfFrameDistributions()
Get frame distribution statistics per library per read length over CDS. Source: `R/report_helpers.R`.

```r
orfFrameDistributions(df, type = "pshifted", weight = "score",
                      orfs = loadRegion(df, part = "cds"),
                      libraries = outputLibs(df, type = type, output.mode = "envirlist"),
                      BPPARAM = BiocParallel::bpparam())
```

**Arguments:**
- `df`: ORFik experiment object
- `type`: Library type to load (default `"pshifted"`)
- `weight`: Column name for read weights (default `"score"`)
- `orfs`: GRangesList of regions to check (default: CDS)

**Returns:** data.table with columns:
- `fraction`: Library name
- `frame`: 0, 1, or 2
- `score`: Coverage count
- `length`: Read length
- `percent`: Coverage percentage of library
- `percent_length`: Coverage percentage per library and length
- `best_frame`: TRUE/FALSE, is this the best frame per length

**Example:**
```r
df <- ORFik.template.experiment()[9,]
dt <- orfFrameDistributions(df, BPPARAM = BiocParallel::SerialParam())
# Check that frame 0 is best frame for all read lengths
all(dt[frame == 0,]$best_frame)
```

## Related Topics
- [pshifting.md](pshifting.md) - P-site detection
- [../features/riboseq_features.md](../features/riboseq_features.md) - ORFscore
