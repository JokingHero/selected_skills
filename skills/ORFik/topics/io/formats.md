# File Format Reference

## Source Files
- `R/utils_imports.R` - Import functions (591 lines)
- `R/utils_exports.R` - Export functions (522 lines)
- `R/utils_format_conversion.R` - Format conversion

## Supported Formats

| Format | Extension | Description | Import | Export |
|-------|-----------|-------------|-------|--------|
| BAM | .bam | Binary alignment | `readBam()` | - |
| BED | .bed | Browser ext data | `fread.bed()` | `export.bed12()` |
| BEDO | .bedo | ORFik GRanges opt | `import.bedo()` | `export.bedo()` |
| BEDOC | .bedoc | ORFik GAlignments opt | `import.bedoc()` | `export.bedoc()` |
| OFST | .ofst | ORFik fast format | `import.ofst()` | `export.ofst()` |
| WIG | .wig | Wiggle track | `readWig()` | `export.wiggle()` |
| BigWig | .bigWig | Indexed wiggle | `readBigWig()` | `export.bigWig()` |
| FSTwig | .fstwig | Paired strand | `import.fstwig()` | `export.fstwig()` |

## Import Functions

### fimport()
Universal file importer.

```r
fimport(path, chrStyle = NULL, param = NULL, strandMode = 0,
        only_unique_mappers = FALSE)
```
**Supports:** BAM, BED, OFST, BEDO, BEDOC, WIG, BigWig, FSTwig

### readBam()
Read BAM files.

```r
readBam(path, chrStyle = NULL, param = NULL, strandMode = 0,
        only_unique_mappers = FALSE)
```

### import.ofst()
Read OFST files.

```r
import.ofst(file, strandMode = 0, seqinfo = NULL)
```

### import.bedo()
Read `.bedo` files (GRanges optimized format).

```r
import.bedo(path)
```

### import.bedoc()
Read `.bedoc` files (GAlignments optimized format).

```r
import.bedoc(path)
```

## Export Functions

### export.ofst()
Export to OFST format.

```r
export.ofst(x, file)
```

### export.bed12()
Export to BED12 format.

```r
export.bed12(grl, file, rgb = 0)
```

### export.bigWig()
Export to BigWig format.

```r
export.bigWig(x, file, split.by.strand = TRUE,
              is_pre_collapsed = FALSE, seq_info = seqinfo(x))
```

### export.wiggle()
Export to WIG format.

```r
export.wiggle(x, file)
```

### export.bedo()
Export GRanges to `.bedo` format.

```r
export.bedo(object, out)
```

### export.bedoc()
Export GAlignments to `.bedoc` format.

```r
export.bedoc(object, out)
```

## Format Conversion

### convertLibs()
Convert library formats.

```r
convertLibs(df, out.dir = libFolder(df), addScoreColumn = TRUE,
            addSizeColumn = TRUE, must.overlap = NULL, method = "None",
            type = "ofst")
# ... additional params, see ?convertLibs
```

### convert_bam_to_ofst()
Convert BAM to OFST.

```r
convert_bam_to_ofst(df, in_files = filepath(df, "default"),
                    out_dir = file.path(libFolder(df), "ofst"),
                    verbose = TRUE, strandMode = rep(0, length(in_files)),
                    only_unique_mappers = uniqueMappers(df))
```

### convert_to_bigWig()
Create BigWig files.

```r
convert_to_bigWig(df, in_files = filepath(df, "pshifted"),
                  out_dir = file.path(libFolder(df), "bigwig"),
                  split.by.strand = TRUE, split.by.readlength = FALSE,
                  seq_info = seqinfo(df))
# ... additional params, see ?convert_to_bigWig
```

## Related Topics
- [overview.md](overview.md) - I/O overview
