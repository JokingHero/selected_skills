# Loading Transcript Regions

Functions to load specific genomic regions.

## Source Files
- `R/txdbHelpers.R` - `loadRegion()`, `loadRegions()`
- `R/grl_region.R` - Region utilities
- `R/ORFs_helpers.R` - `txNames()`
- `R/gr_helpers.R` - `groupGRangesBy()`

## loadRegion()

Load a specific transcript region.

```r
loadRegion(txdb, part = "tx", names.keep = NULL,
           by = "tx", skip.optimized = FALSE)
```

### Available Parts

| Part | Description | GenomicFeatures equivalent |
|------|-------------|---------------------------|
| `tx` | All transcripts | `transcriptsBy()` |
| `mrna` | Transcripts with CDS | Filtered `tx` |
| `ncRNA` | Non-coding transcripts | Filtered `tx` |
| `leader` | 5' UTRs | `fiveUTRsByTranscript()` |
| `cds` | Coding sequences | `cdsBy()` |
| `trailer` | 3' UTRs | `threeUTRsByTranscript()` |
| `intron` | Introns | `intronsByTranscript()` |
| `uorfs` | Upstream ORFs | Must be pre-computed |

Many aliases are accepted (e.g. `"leaders"`, `"5utr"`, `"fiveUTRs"` all map to leaders). See `regionAliasMap()` for the full list.

### Arguments

- `txdb`: TxDb, path, or experiment
- `part`: Region type (see table)
- `names.keep`: Subset to these names
- `by`: `"tx"` or `"gene"`
- `skip.optimized`: Don't use pre-computed RDS

### Examples

```r
# Basic usage
cds <- loadRegion(txdb, "cds")
leaders <- loadRegion(txdb, "leader")
trailers <- loadRegion(txdb, "trailer")

# Subset
tx_names <- filterTranscripts(txdb, 30, 150, 30)
cds_subset <- loadRegion(txdb, "cds", names.keep = tx_names)

# From experiment
cds <- loadRegion(df, "cds")

# By gene
cds_by_gene <- loadRegion(txdb, "cds", by = "gene")
```

## loadRegions()

Load multiple regions at once. Assigns regions to environment via `assign()`.

```r
loadRegions(txdb, parts = c("mrna", "leaders", "cds", "trailers"),
            extension = "", names.keep = NULL,
            by = "tx", skip.optimized = FALSE,
            envir = .GlobalEnv)
```

**Returns:** `invisible(NULL)`. Regions are assigned into `envir` (default `.GlobalEnv`), not returned as a list.

```r
loadRegions(txdb, c("leaders", "cds", "trailers"))
# leaders, cds, trailers now exist in .GlobalEnv
```

## Region Utilities

### txNames()
Get transcript names from GRangesList. Source: `R/ORFs_helpers.R`.

```r
txNames(grl, ref = NULL, unique = FALSE)
```

### groupGRangesBy()
Group GRanges into GRangesList. Source: `R/gr_helpers.R`.

```r
groupGRangesBy(gr, other = NULL)
```

## Related Topics
- [txdb.md](txdb.md) - TxDb management
- [cage_tss.md](cage_tss.md) - TSS reassignment
