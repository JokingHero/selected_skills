# Ribo-seq Features

Features specific to Ribo-seq analysis.

## Source Files
- `R/riboseq_features.R` - Feature functions
- `R/sequence_features.R` - `fractionLength()`
- `R/compute_Features.R` - `computeFeatures()`

## Coverage Features

### fpkm()
Fragments Per Kilobase per Million.

```r
fpkm(grl, reads, pseudoCount = 0, librarySize = "full", weight = 1L)
```

**librarySize options:**
- `"full"`: All reads
- `"overlapping"`: Reads overlapping grl
- `"DESeq"`: Total overlaps

### fractionLength()
Ratio of ORF/region width to transcript length. Source: `R/sequence_features.R`.

```r
fractionLength(grl, tx_len = widthPerGroup(tx, TRUE), tx = NULL)
```

**Arguments:**
- `grl`: GRangesList of regions (leaders, CDS, 3' UTRs, or ORFs)
- `tx_len`: Named integer vector of transcript lengths
- `tx`: GRangesList of transcripts (convenience wrapper to compute `tx_len`)

**Returns:** Numeric vector of ratios (widths of grl / tx_len)

## Distribution Features

### entropy()
Percentage of maximum entropy (0-1).

```r
entropy(grl, reads, weight = 1L, is.sorted = FALSE, overlapGrl = NULL)
```

**Interpretation:**
- 0: No reads or all at one position
- 0.5-0.99: Multiple positions covered
- 1: Perfect uniform coverage

### floss()
Fragment Length Organization Similarity Score.

```r
floss(grl, RFP, cds, start = 26, end = 34, weight = 1L)
```

Compares read length distribution in ORF vs CDS.
- 0: Identical distribution (or no reads)
- Higher values: More divergent distribution

## Position Features

### disengagementScore()
Ratio of ORF reads to reads downstream of ORF to transcript end. Pseudo-count of 1 added to both.

```r
disengagementScore(grl, RFP, GtfOrTx, RFP.sorted = FALSE,
                   weight = 1L, overlapGrl = NULL)
```

**Arguments:**
- `grl`: GRangesList of ORFs/regions
- `RFP`: Ribo-seq reads (GAlignments/GRanges)
- `GtfOrTx`: TxDb or GRangesList of transcripts (required)
- `RFP.sorted`: Set TRUE if reads pre-sorted within tx
- `overlapGrl`: Pre-computed countOverlaps for speed

**Returns:** Named numeric vector. Range: 0 to Inf.

### insideOutsideORF()
Inside/Outside score: ratio of reads over ORF to reads outside ORF within transcript. Pseudo-count of 1 added.

```r
insideOutsideORF(grl, RFP, GtfOrTx, ds = NULL,
                 RFP.sorted = FALSE, weight = 1L, overlapGrl = NULL)
```

**Arguments:**
- `ds`: Pre-computed disengagement scores (saves time if available)

**Returns:** Named numeric vector of IO scores.

### ribosomeReleaseScore()
ORF reads vs 3' UTR reads, normalized by lengths. Optionally normalized by RNA.

```r
ribosomeReleaseScore(grl, RFP, GtfOrThreeUtrs, RNA = NULL,
                     weight.RFP = 1L, weight.RNA = 1L, overlapGrl = NULL)
```

**Arguments:**
- `GtfOrThreeUtrs`: TxDb (extracts 3' UTRs) or GRangesList of 3' UTRs
- `RNA`: Optional RNA-seq reads for normalization
- `weight.RFP`/`weight.RNA`: Weight columns for RFP and RNA

**Returns:** Named numeric vector (NA if no 3' UTR found for transcript).

### ribosomeStallingScore()
Measures stalling at stop codons. Defined as (RPFs over stop codons / 3) / (RPFs over ORF / ORF length). Pseudo-count of 1 added.

```r
ribosomeStallingScore(grl, RFP, weight = 1L, overlapGrl = NULL)
```

### startRegionCoverage()
Number of reads in the start region of each ORF.

```r
startRegionCoverage(grl, RFP, tx = NULL, is.sorted = TRUE,
                    upstream = 2L, downstream = 2L, weight = 1L)
```

**Arguments:**
- `upstream`/`downstream`: Window around start site (default: 2 each, total width 5)
- If `tx` is NULL, upstream forced to 0

**Returns:** Numeric vector of counts.

### initiationScore()
Distance-matrix scoring comparing ORF TIS coverage profile to average CDS TIS profile.

```r
initiationScore(grl, cds, tx, reads, pShifted = TRUE, weight = "score")
```

**Arguments:**
- `grl`: GRangesList of ORFs
- `cds`: GRangesList of coding sequences
- `tx`: GRangesList of transcripts
- `reads`: Ribo-seq reads
- `pShifted`: Are reads p-shifted?
- `weight`: Weight column (default `"score"`)

**Score interpretation:**
- `0.000`: No reads
- `-1.000`: Identical to average CDS TIS profile
- `1.000`: Maximum different from average CDS

**Returns:** Named numeric vector, one score per ORF.

## Translational Efficiency

### translationalEff()
TE = Ribo-seq FPKM / RNA-seq FPKM

```r
translationalEff(grl, RNA, RFP, tx, with.fpkm = FALSE,
                 pseudoCount = 0, librarySize = "full",
                 weight.RFP = 1L, weight.RNA = 1L)
```

**Returns:**
- If `with.fpkm = FALSE`: Numeric vector of TE values
- If `with.fpkm = TRUE`: data.table with fpkmRFP, fpkmRNA, te

## ORFscore

### orfScore()
Frame bias score for ORF validation. Uses chi-squared-like log2 scoring of reads per frame.

```r
orfScore(grl, RFP, is.sorted = FALSE, weight = "score",
         overlapGrl = NULL, coverage = NULL, stop3 = TRUE)
```

**Arguments:**
- `weight`: Default `"score"`
- `coverage`: Pre-computed coveragePerTiling data.table (for speed)
- `stop3`: Stop if any ORF has width < 3

**Returns:** data.table with 4 columns:
- `frame_zero_RP`: Frame 0 read count
- `frame_one_RP`: Frame 1 read count
- `frame_two_RP`: Frame 2 read count
- `ORFScores`: The ORFscore (positive = frame 0 dominant, negative = other frame dominant)

## Feature Summary Table

| Feature | Range | Interpretation |
|---------|-------|----------------|
| fpkm | 0-Inf | Expression level |
| entropy | 0-1 | Coverage uniformity |
| floss | 0-0.5 | Read length match to CDS (0 = identical) |
| disengagementScore | 0-Inf | ORF vs downstream reads |
| insideOutsideORF | 0-Inf | ORF vs outside-ORF reads |
| ribosomeReleaseScore | 0-Inf | ORF vs 3'UTR (length normalized) |
| ribosomeStallingScore | 0-Inf | Stop codon vs ORF density |
| startRegionCoverage | 0-Inf | Read counts at start region |
| initiationScore | -1 to 1 | TIS profile similarity to CDS |
| TE | 0-Inf | Translational efficiency |
| orfScore | -Inf to Inf | Frame bias |

## Related Topics
- [../features/overview.md](../features/overview.md) - All features
- [pshifting.md](pshifting.md) - P-site shifting
