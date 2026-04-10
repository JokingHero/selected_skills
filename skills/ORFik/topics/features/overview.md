# Features Overview

Feature computation for ORF analysis.

## Source Files
- `R/compute_Features.R` - Main feature function
- `R/riboseq_features.R` - Individual feature functions

## computeFeatures()

Compute all features at once. Transcript regions are loaded automatically from Gtf.

```r
computeFeatures(grl, RFP, RNA = NULL, Gtf, faFile = NULL,
                riboStart = 26, riboStop = 34,
                sequenceFeatures = TRUE, uorfFeatures = TRUE,
                grl.is.sorted = FALSE,
                weight.RFP = 1L, weight.RNA = 1L)
```

**Arguments:**
- `grl`: GRangesList of ORFs to score
- `RFP`: Ribo-seq reads (GAlignments/GRanges/GRangesList)
- `RNA`: optional RNA-seq reads (enables TE and RNA-normalized features)
- `Gtf`: TxDb object or path to gtf/gff/.sqlite (required; loads tx, cds, leaders, trailers internally)
- `faFile`: path to FASTA or BSgenome (enables sequence features)
- `riboStart`/`riboStop`: read length range for FLOSS (default 26-34)
- `sequenceFeatures`: logical, include Kozak, GC, codons, fractionLength, uORF features
- `uorfFeatures`: logical, include distORFCDS, inFrame, isOverlapping, rankInTx
- `grl.is.sorted`: logical, set TRUE if grl is already sorted (speed optimization)
- `weight.RFP`/`weight.RNA`: weight column or 1L

**Returns:** data.table with one row per ORF, one column per feature

## Feature Categories

### Coverage Features
- `countRFP` - Raw Ribo-seq counts
- `fpkmRFP` - FPKM of Ribo-seq
- `fpkmRNA` - FPKM of RNA-seq (if RNA provided)
- `te` - Translational efficiency: fpkmRFP / fpkmRNA (if RNA provided)

### Distribution Features
- `floss` - Fragment length similarity to CDS (0-1)
- `entropyRFP` - Read distribution uniformity (0-1)

### Frame Features
- `ORFScores` - Frame periodicity score (log2 chi-squared)

### Position Features
- `disengagementScores` - RPFs over ORF / RPFs downstream to tx end
- `RRS` - Ribosome release score (ORF vs 3' UTR)
- `RSS` - Ribosome stalling score (stop codon vs ORF)
- `ioScore` - Inside/outside ORF coverage ratio
- `startCodonCoverage` - Coverage over start codon region
- `startRegionCoverage` - Coverage over codons 2 & 3
- `startRegionRelative` - startCodonCoverage / startRegionCoverage

### Sequence Features (requires faFile)
- `kozak` - Kozak sequence score (0-1)
- `gc` - GC content (0-1)
- `StartCodons` - Start codon string (e.g. "ATG")
- `StopCodons` - Stop codon string (e.g. "TAA")
- `fractionLengths` - ORF length / transcript length

### uORF Features (requires sequenceFeatures = TRUE, uorfFeatures = TRUE)
- `distORFCDS` - Distance from ORF stop to CDS start
- `inFrameCDS` - Is ORF in frame with CDS
- `isOverlappingCds` - Does ORF overlap CDS
- `rankInTx` - ORF rank by position in transcript

## Related Topics
- [riboseq_features.md](riboseq_features.md) - Ribo-seq features
- [sequence_features.md](sequence_features.md) - Sequence features
