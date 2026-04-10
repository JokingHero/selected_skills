# GRangesList Utilities

Functions specific to GRangesList objects.

## Source Files
- `R/grl_helpers.R` - Main helpers (888 lines)
- `R/grl_extend.R` - Extension functions
- `R/grl_region.R` - Region utilities
- `R/ORFs_helpers.R` - ORF helpers

## Grouping

### groupGRangesBy()
Group GRanges by column.

```r
groupGRangesBy(gr, other = NULL)
```

### groupings()
Get group indices.

```r
groupings(grl)  # Returns integer vector
```

## Width Operations

### widthPerGroup()
Total width per group.

```r
widthPerGroup(grl, keep.names = TRUE)
```

### numExonsPerGroup()
Exon count per group.

```r
numExonsPerGroup(grl, keep.names = TRUE)
```

### numCodons()
Codon count per group.

```r
numCodons(grl)
```

## Position Access

### startSites(), stopSites()
```r
startSites(grl, asGR = FALSE, keep.names = FALSE, is.sorted = FALSE)
stopSites(grl, asGR = FALSE, keep.names = FALSE, is.sorted = FALSE)
```

### txNames()
Get transcript names from ORF names.

```r
txNames(grl, ref = NULL, unique = FALSE)
```

## Extension

### extendLeaders()
```r
extendLeaders(grl, extension = 1000)
```

### extendTrailers()
```r
extendTrailers(grl, extension = 1000)
```

## Coordinate Mapping

### pmapToTranscriptF()
Genome to transcript coordinates.

```r
pmapToTranscriptF(x, transcripts, ignore.strand = FALSE,
                  x.is.sorted = TRUE, tx.is.sorted = TRUE)
```

### pmapFromTranscriptF()
Transcript to genome coordinates.

```r
pmapFromTranscriptF(x, transcripts, removeEmpty = FALSE)
```

## Related Topics
- [granges.md](granges.md) - GRanges helpers
- [ranges.md](ranges.md) - Range operations
