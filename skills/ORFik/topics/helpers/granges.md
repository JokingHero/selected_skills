# GenomicRanges Helpers

Utilities for GRanges and GRangesList objects.

## Source Files
- `R/grl_helpers.R` - GRangesList helpers (888 lines)
- `R/gr_helpers.R` - GRanges helpers
- `R/grl_region.R` - Region utilities
- `R/ORFs_helpers.R` - ORF helpers

## Grouping Functions

### groupGRangesBy()
Group GRanges into GRangesList.

```r
groupGRangesBy(gr, other = NULL)
```

### groupings()
Get group indices.

```r
groupings(grl)
```

## Width/Length Functions

### widthPerGroup()
Total width per group.

```r
widthPerGroup(grl, keep.names = TRUE)
```

### numExonsPerGroup()
Number of exons per group.

```r
numExonsPerGroup(grl, keep.names = TRUE)
```

### numCodons()
Number of codons (width/3).

```r
numCodons(grl)
```

## Exon Access

### firstExonPerGroup()
```r
firstExonPerGroup(grl)
```

### lastExonPerGroup()
```r
lastExonPerGroup(grl)
```

### firstStartPerGroup(), firstEndPerGroup()
```r
firstStartPerGroup(grl, keep.names = TRUE)
firstEndPerGroup(grl, keep.names = TRUE)
```

## Extension Functions

### extendLeaders()
Extend 5' UTRs upstream.

```r
extendLeaders(grl, extension = 1000)
```

### extendTrailers()
Extend 3' UTRs downstream.

```r
extendTrailers(grl, extension = 1000)
```

### downstreamFromPerGroup()
Get downstream part from position (inclusive).

```r
downstreamFromPerGroup(tx, downstreamFrom)
```

### flankPerGroup()
Get start and end site per group as GRangesList.

```r
flankPerGroup(grl)
```

## Position Functions

### startSites(), stopSites()
Get start/stop positions per group.

```r
startSites(grl, asGR = FALSE, keep.names = FALSE, is.sorted = FALSE)
stopSites(grl, asGR = FALSE, keep.names = FALSE, is.sorted = FALSE)
```

### pmapToTranscriptF(), pmapFromTranscriptF()
Map coordinates between transcript and genome.

```r
pmapToTranscriptF(x, transcripts, ignore.strand = FALSE,
                  x.is.sorted = TRUE, tx.is.sorted = TRUE)
pmapFromTranscriptF(x, transcripts, removeEmpty = FALSE)
```

## Sorting

### sortPerGroup()
Sort within each group.

```r
sortPerGroup(grl, ignore.strand = FALSE, quick.rev = FALSE)
```

### uniqueOrder()
Get unique sort order. Source: `R/ORFs_helpers.R`.

```r
uniqueOrder(grl)
```

## Strand Operations

### strandBool()
Get strand as boolean (+ = TRUE).

```r
strandBool(grl)
```

## Related Topics
- [grangeslist.md](grangeslist.md) - GRangesList specifics
- [ranges.md](ranges.md) - Range operations
