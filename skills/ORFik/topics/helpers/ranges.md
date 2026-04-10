# Range Operations

Operations on genomic ranges.

## Source Files
- `R/ranges_helpers.R` - Range helpers (675 lines)
- `R/gr_positions.R` - Position helpers
- `R/sequence_features.R` - Sequence features
- `R/feature_helpers.R` - Feature helpers

## Overlap Functions

### countOverlapsW()
Weighted overlap counting.

```r
countOverlapsW(query, subject, weight = NULL, ...)
```

## Distance Functions

### distToCds()
Distance from ORF end to CDS start. Matching by transcript names.

```r
distToCds(ORFs, fiveUTRs, cds = NULL)
```

### distToTSS()
Distance from ORF start to transcript start site.

```r
distToTSS(ORFs, tx)
```

## Reduce Functions

### reduceKeepAttr()
Reduce while keeping metadata.

```r
reduceKeepAttr(grl, keep.names = FALSE, drop.empty.ranges = FALSE,
               min.gapwidth = 1L, ...)
# ... additional params, see ?reduceKeepAttr
```

## Tile Functions

### tile1()
Tile into single positions.

```r
tile1(grl)
```

## Conversion

### convertToOneBasedRanges()
Convert to 1bp ranges.

```r
convertToOneBasedRanges(gr, method = "5prime", addScoreColumn = FALSE,
                        addSizeColumn = FALSE, after.softclips = TRUE,
                        along.reference = FALSE)
# ... additional params, see ?convertToOneBasedRanges
```

### asTX()
Convert to transcript coordinates.

```r
asTX(grl, reference, ignore.strand = FALSE,
     x.is.sorted = TRUE, tx.is.sorted = TRUE)
```

## Related Topics
- [granges.md](granges.md) - GRanges helpers
- [grangeslist.md](grangeslist.md) - GRangesList helpers
