# I/O Overview

Import and export NGS data files.

## Source Files
- `R/utils_imports.R` - Import functions (591 lines)
- `R/utils_exports.R` - Export functions (522 lines)

## Import Functions

### fimport()
Universal importer - auto-detects format.

```r
fimport(path, chrStyle = NULL, param = NULL, strandMode = 0,
        only_unique_mappers = FALSE)
```

**Supported formats:**
- BAM/CRAM alignment files
- BED/BED12 files
- OFST (ORFik fast format)
- WIG/BigWig files
- FSTwig (paired strand files)

### readBam()
Read BAM with optional filtering.

```r
readBam(path, chrStyle = NULL, param = NULL, strandMode = 0,
        only_unique_mappers = FALSE)
```

## Export Functions

### export.ofst()
Fast ORFik format.

```r
export.ofst(x, file)
```

### export.bed12()
BED12 format for genome browsers.

```r
export.bed12(grl, file, rgb = 0)
```

### export.wiggle()
WIG format for IGV/UCSC.

```r
export.wiggle(x, file)
```

### export.bigWig()
Indexed BigWig format.

```r
export.bigWig(x, file, split.by.strand = TRUE,
              is_pre_collapsed = FALSE, seq_info = seqinfo(x))
```

## Related Topics
- [formats.md](formats.md) - Format reference
