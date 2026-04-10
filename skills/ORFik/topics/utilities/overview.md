# Utilities

General utility functions.

## Source Files
- `R/utils.R` - General utilities (710 lines)
- `R/utils_directory_config.R` - Configuration
- `R/utils_collapse.R` - Collapse duplicates
- `R/coverage_filters.R` - Coverage filters
- `R/feature_helpers.R` - Feature helpers
- `R/gr_helpers.R` - GRanges helpers

## File Utilities

### file_ext_without_compression()
Get file extension ignoring compression.

```r
file_ext_without_compression(path)  # "file.bam.gz" -> "bam"
```

### remove.file_ext()
Remove file extension.

```r
remove.file_ext(path, basename = TRUE)
```

### findFa()
Find FASTA file.

```r
findFa(path)  # Returns FaFile object
```

## Data Processing

### collapseDuplicatedReads()
Collapse duplicate reads, adding a score column with counts.

```r
collapseDuplicatedReads(x, addScoreColumn = TRUE, ...)
```

**Arguments:**
- `x`: GRanges, GAlignments, or GAlignmentPairs object
- `addScoreColumn`: Add score column with duplicate counts (default TRUE)
- For GRanges method: additional params `addSizeColumn`, `reuse.score.column`

**Returns:** Same class as input, with score column indicating read counts

### readWidths()
Get read widths (handling soft-clips and reference alignment).

```r
readWidths(reads, after.softclips = TRUE, along.reference = FALSE)
```

**Arguments:**
- `reads`: GRanges, GAlignments, or GAlignmentPairs
- `after.softclips`: Exclude soft-clipped bases (default TRUE)
- `along.reference`: Use reference-aligned length (default FALSE)

**Returns:** integer vector of widths

### getWeights()
Get weights from reads.

```r
getWeights(reads, weight = 1L)
```

## Sequence Operations

### validSeqlevels()
Get matching seqlevels.

```r
validSeqlevels(grl, reads)
```

### matchSeqStyle()
Match chromosome style.

```r
matchSeqStyle(grl, chrStyle)
```

## Filtering

### filterTranscripts()
Filter by minimum lengths.

```r
filterTranscripts(txdb, minFiveUTR = 30L, minCDS = 150L,
                  minThreeUTR = 30L)
```

### filterExtremePeakGenes()
Remove genes with extreme coverage peaks for cleaner plots.

```r
filterExtremePeakGenes(tx, reads,
                        upstream = NULL, downstream = NULL,
                        multiplier = "0.99",
                        min_cutoff = "0.999",
                        pre_filter_minimum = 0,
                        average = "median")
```

**Arguments:**
- `tx`: GRangesList of transcripts
- `reads`: GRanges/GAlignments of reads
- `multiplier`: Quantile or numeric threshold (default "0.99")
- `min_cutoff`: Minimum cutoff quantile or value (default "0.999")
- `pre_filter_minimum`: Remove positions with coverage below this before filtering
- `average`: "median" or "mean" for scaling

**Returns:** filtered GRangesList

## Counting

### countOverlapsW()
Weighted overlap counting.

```r
countOverlapsW(query, subject, weight = NULL, ...)
```

**Arguments:**
- `query`: GRanges or GRangesList to count overlaps for
- `subject`: GRanges reads
- `weight`: NULL (unweighted) or column name string (e.g. "score")

**Returns:** numeric vector of (weighted) overlap counts

### hasHits() *(internal)*
Check for overlaps (logical per group).

```r
hasHits(grl, reads, keep.names = FALSE, overlaps = NULL)
```

**Arguments:**
- `grl`: GRangesList
- `reads`: GRanges
- `keep.names`: Keep names on result (default FALSE)
- `overlaps`: Pre-computed countOverlaps result, or NULL

**Returns:** logical vector, TRUE if group has any overlapping reads

## Configuration

### config()
Load ORFik directory configuration.

```r
config(file = config_file(),
       old_config_location = "~/Bio_data/ORFik_config.csv")
```

**Returns:** named character vector with elements: fastq, bam, ref, exp

### config.save()
Save/update directory configuration.

```r
config.save(file = config_file(),
            fastq.dir = file.path(base.dir, "raw_data"),
            bam.dir = file.path(base.dir, "processed_data"),
            reference.dir = file.path(base.dir, "references"),
            exp.dir = file.path(base.dir, "ORFik_experiments/"),
            base.dir = "~/Bio_data",
            conf = data.frame(...))
```

**Arguments:**
- `file`: Config file path
- `fastq.dir`: Directory for raw fastq files
- `bam.dir`: Directory for processed bam files
- `reference.dir`: Directory for genome references
- `exp.dir`: Directory for experiment CSV files
- `base.dir`: Base directory (default "~/Bio_data")

### config_file()
Get path to ORFik config file in BiocFileCache.

```r
config_file(cache = BiocFileCache::getBFCOption("CACHE"),
            query = "ORFik_config")
```

## Related Topics
- [../experiment/overview.md](../experiment/overview.md) - Experiments
