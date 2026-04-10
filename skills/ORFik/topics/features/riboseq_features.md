# Ribo-seq Specific Features

Features computed from Ribo-seq data.

## Source Files
- `R/riboseq_features.R` - All ribo-seq features

## FLOSS (Fragment Length Similarity)
Compare read length distribution to annotated CDS.

```r
floss(grl, RFP, cds, start = 26, end = 34, weight = 1L)
```
**Interpretation:**
- 0 = Identical to CDS distribution (or no reads in range)
- Higher values = More divergent from CDS distribution

## Entropy
Uniformity of read distribution across codons.

```r
entropy(grl, reads, weight = 1L, is.sorted = FALSE,
        overlapGrl = NULL)
```
**Interpretation:**
- 0 = No reads or all reads at single position
- 1 = Perfect uniform distribution across all codons

## Translational Efficiency
Ribo-seq / RNA-seq FPKM ratio.

```r
translationalEff(grl, RNA, RFP, tx, with.fpkm = FALSE,
                 pseudoCount = 0, librarySize = "full",
                 weight.RFP = 1L, weight.RNA = 1L)
```
**Returns:** Numeric vector, or data.table with `fpkmRFP`, `fpkmRNA`, `te` columns if `with.fpkm = TRUE`

## Disengagement Score
RPFs over ORF / RPFs downstream to transcript end. Pseudo-count of 1 added to both.

```r
disengagementScore(grl, RFP, GtfOrTx, RFP.sorted = FALSE,
                   weight = 1L, overlapGrl = NULL)
```
**Interpretation:** Range 0-Inf. Higher = more reads concentrated in ORF vs downstream.

## Ribosome Release Score (RRS)
(RPFs over ORF / ORF length) / (RPFs over 3'UTR / 3'UTR length), optionally RNA-normalized.

```r
ribosomeReleaseScore(grl, RFP, GtfOrThreeUtrs, RNA = NULL,
                     weight.RFP = 1L, weight.RNA = 1L,
                     overlapGrl = NULL)
```
**Requires:** 3' UTR annotation (GtfOrThreeUtrs: TxDb or GRangesList of 3' UTRs)

## Ribosome Stalling Score (RSS)
(RPFs over stop codon / 3) / (RPFs over ORF / ORF length).

```r
ribosomeStallingScore(grl, RFP, weight = 1L, overlapGrl = NULL)
```

## ORFscore
Frame-specific read distribution (log2 chi-squared statistic).

```r
orfScore(grl, RFP, is.sorted = FALSE, weight = "score",
         overlapGrl = NULL, coverage = NULL, stop3 = TRUE)
```
**Returns:** data.table with 4 columns: `ORFScores`, `frame_zero_RP`, `frame_one_RP`, `frame_two_RP`

## Initiation Score
Measures how similar each ORF's TIS coverage profile is to the average CDS TIS profile.

```r
initiationScore(grl, cds, tx, reads, pShifted = TRUE,
                weight = "score")
```
**Interpretation:**
- 0 = No reads
- -1 = Identical to average CDS TIS
- 1 = Maximum different from CDS TIS

## Start Region Coverage
Reads in the start region of each ORF.

```r
startRegionCoverage(grl, RFP, tx = NULL, is.sorted = TRUE,
                    upstream = 2L, downstream = 2L, weight = 1L)
```
**Returns:** Numeric vector of counts per ORF

## Inside/Outside ORF
(Reads inside ORF) / (reads outside ORF but within transcript). Pseudo-count of 1.

```r
insideOutsideORF(grl, RFP, GtfOrTx, ds = NULL,
                 RFP.sorted = FALSE, weight = 1L,
                 overlapGrl = NULL)
```

## Coverage Features
- `fpkm()` - FPKM normalization
- `fractionLength()` - ORF length / transcript length
- `countOverlapsW()` - Weighted overlap counts

## Related Topics
- [overview.md](overview.md) - computeFeatures()
- [sequence_features.md](sequence_features.md) - Sequence features
