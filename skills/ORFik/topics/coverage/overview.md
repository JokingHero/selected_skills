# Coverage Overview

Compute and manipulate NGS coverage data.

## Source Files
- `R/coverage_helpers.R` - Core coverage functions
- `R/covRLE_class.R` - covRle and covRleList classes
- `R/utils_format_conversion.R` - Library conversion utilities

## covRle Class

Efficient coverage storage and computation.

```r
covRle(forward = RleList(), reverse = RleList())
```

### covRleList()
```r
covRleList(list, fraction = names(list))
```

### covRleFromGR()
Convert GRanges/GAlignments to covRle.

```r
covRleFromGR(x, weight = "AUTO", ignore.strand = FALSE)
```

**Returns:** covRle object

### convert_to_covRle()
Convert experiment libraries to covRle format (saved to disc).

```r
convert_to_covRle(df, in_files = filepath(df, "pshifted"),
                  out_dir = file.path(libFolder(df), "cov_RLE"),
                  split.by.strand = TRUE, split.by.readlength = FALSE,
                  seq_info = seqinfo(df), weight = "score",
                  # ... additional params, see ?convert_to_covRle
                  )
```

### convert_to_covRleList()
Convert experiment libraries to covRleList objects (split by readlength).

```r
convert_to_covRleList(df, in_files = filepath(df, "pshifted"),
                      out_dir = file.path(libFolder(df), "cov_RLE_List"),
                      out_dir_merged = file.path(libFolder(df), "cov_RLE"),
                      split.by.strand = TRUE,
                      seq_info = seqinfo(df), weight = "score",
                      # ... additional params, see ?convert_to_covRleList
                      )
```

## Coverage Computation
### coveragePerTiling()
Get coverage per position for each group in a GRangesList.

```r
coveragePerTiling(grl, reads, is.sorted = FALSE,
                  keep.names = TRUE, as.data.table = FALSE,
                  withFrames = FALSE, weight = "score",
                  drop.zero.dt = FALSE, fraction = NULL)
```
**Returns:** RleList, or data.table if `as.data.table = TRUE`

### coverageByTranscriptFST()
Fast coverage from fstwig index files.

```r
coverageByTranscriptFST(grl, fst_index, columns = NULL)
```

## Related Topics
- [covrle.md](covrle.md) - covRle class details
- [heatmaps.md](heatmaps.md) - Coverage heatmaps
