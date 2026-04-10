# File Path Management

Managing file paths for experiment libraries.

## Source Files
- `R/experiment.R` - `filepath()`, `convertLibs()`
- `R/utils_format_conversion.R` - `convert_to_bigWig()`, `convert_to_covRle()`, `convert_to_covRleList()`

## filepath()

Get file paths for libraries.

```r
filepath(df, type, basename = FALSE,
         fallback = type %in% c("pshifted", "bed", "ofst", "bedoc", "bedo"),
         suffix_stem = "AUTO",
         base_folders = libFolder(df, unique_mappers = only_unique_mappers),
         only_unique_mappers = uniqueMappers(df) & type != "default")
```

**Arguments:**
- `type`: File type to return
- `basename`: Return just filenames (default FALSE)
- `fallback`: Fall back to ofst/default if type missing
- `only_unique_mappers`: logical, default `uniqueMappers(df) & type != "default"`

**Types:**
| Type | Description | Directory |
|------|-------------|-----------|
| `default` | Original files | Base directory |
| `ofst` | OFST format | `/ofst/` |
| `pshifted` | P-shifted files (ofst/bigwig/wig/bed priority) | `/pshifted/` |
| `bed` | BED format | `/bed/` |
| `bedo` | BEDO legacy format | `/bedo/` |
| `bedoc` | BEDOC legacy format | `/bedoc/` |
| `bigwig` | BigWig format | `/bigwig/` |
| `cov` | covRle | `/cov_RLE/` |
| `covl` | covRleList | `/cov_RLE_List/` |

**Example:**
```r
filepath(df, "default")      # Original bam/ofst files
filepath(df, "pshifted")     # P-shifted files (falls back to ofst, then default)
filepath(df, "bigwig")       # BigWig files
```

## libFolder()

Get library directory paths.

```r
libFolder(df, mode = "first", unique_mappers = uniqueMappers(df))
```

**Modes:**
- `"first"`: First library's directory
- `"unique"`: Unique directories
- `"all"`: All directories

## File Format Conversion

### convertLibs()
Convert between formats. Uses already-loaded libraries when available.

```r
convertLibs(df,
            out.dir = libFolder(df),
            addScoreColumn = TRUE,
            addSizeColumn = TRUE,
            must.overlap = NULL,
            method = "None",
            type = "ofst",
            input.type = "ofst",
            # ... additional params, see ?convertLibs
            )
```

**Arguments:**
- `type`: Output format: `"ofst"`, `"bigWig"`, `"wig"`, `"bedo"`, or `"bedoc"`
- `input.type`: Input format (default `"ofst"`)
- `out.dir`: Output directory, default `libFolder(df)`. Set to NULL to only reassign R objects.
- `method`: Reduction method, default `"None"`. See `?convertToOneBasedRanges`

### convert_to_bigWig()
Create BigWig files from pshifted data.

```r
convert_to_bigWig(df,
                  in_files = filepath(df, "pshifted"),
                  out_dir = file.path(libFolder(df), "bigwig"),
                  split.by.strand = TRUE,
                  split.by.readlength = FALSE,
                  seq_info = seqinfo(df),
                  weight = "score",
                  is_pre_collapsed = FALSE,
                  verbose = TRUE)
```

### convert_to_covRle()
Create covRle objects from pshifted data.

```r
convert_to_covRle(df,
                  in_files = filepath(df, "pshifted"),
                  out_dir = file.path(libFolder(df), "cov_RLE"),
                  split.by.strand = TRUE,
                  split.by.readlength = FALSE,
                  seq_info = seqinfo(df),
                  weight = "score",
                  format = "qs",
                  verbose = TRUE)
```

### convert_to_covRleList()
Create covRleList objects, reads separated by readlength for faster coverage.

```r
convert_to_covRleList(df,
                      in_files = filepath(df, "pshifted"),
                      out_dir = file.path(libFolder(df), "cov_RLE_List"),
                      out_dir_merged = file.path(libFolder(df), "cov_RLE"),
                      split.by.strand = TRUE,
                      seq_info = seqinfo(df),
                      weight = "score",
                      format = "qs",
                      verbose = TRUE)
```

Set `out_dir_merged` to NULL to skip creating merged covRle files.

## Related Topics
- [api.md](api.md) - Experiment methods
- [../io/formats.md](../io/formats.md) - File formats
