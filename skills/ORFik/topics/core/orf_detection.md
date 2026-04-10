# ORF Detection

Functions for finding Open Reading Frames in sequences and genomic coordinates.

## Source Files
- `R/find_ORFs.R` - Core ORF finding functions
- `R/ORFs_helpers.R` - ORF manipulation helpers (defineTrailer, mapToGRanges, txNames, uniqueGroups, uniqueOrder, longestORFs)
- `R/ranges_helpers.R` - makeORFNames
- `R/sequence_features.R` - isInFrame, isOverlapping
- `R/riboseq_features.R` - orfScore

## Main Functions

### findORFs()
Find ORFs in simple sequences (transcript coordinates).

```r
findORFs(seqs, startCodon = startDefinition(1),
         stopCodon = stopDefinition(1), longestORF = TRUE,
         minimumLength = 0)
```

**Arguments:**
- `seqs`: DNAStringSet or character vector of sequences
- `startCodon`: Start codon pattern (default: "ATG|TTG|CTG")
- `stopCodon`: Stop codon pattern (default: "TAA|TAG|TGA")
- `longestORF`: Keep only longest ORF per stop codon
- `minimumLength`: Min ORF length excluding start/stop (0 = 6bp total)

**Returns:** IRangesList of ORF positions relative to input sequences

**Example:**
```r
findORFs("ATGTAA")  # Simple ORF
findORFs("ATGATGTAA", longestORF = FALSE)  # All ORFs
```

---

### findMapORFs()
Find ORFs on transcript sequences and map to genomic coordinates.

```r
findMapORFs(grl, seqs, startCodon = startDefinition(1),
            stopCodon = stopDefinition(1), longestORF = TRUE,
            minimumLength = 0, groupByTx = FALSE,
            grl_is_sorted = FALSE)
```

**Arguments:**
- `grl`: GRangesList of exons (genomic coordinates)
- `seqs`: Sequences matching grl order
- `groupByTx`: Group by transcript (TRUE) or by ORF (FALSE)
- `grl_is_sorted`: logical, set TRUE if negative strand exons are already sorted descending (saves time)

**Returns:** GRangesList of ORFs in genomic coordinates

**Example:**
```r
grl <- GRangesList(tx1 = GRanges("chr1", IRanges(c(10, 21), c(15, 25)), "-"))
seqs <- DNAStringSet("ATGATGTAA")
findMapORFs(grl, seqs)  # Maps to genomic coords with splicing
```

---

### findORFsFasta()
Find ORFs in FASTA files (prokaryotic genomes or transcript sequences).

```r
findORFsFasta(filePath, startCodon = startDefinition(1),
              stopCodon = stopDefinition(1), longestORF = TRUE,
              minimumLength = 0, is.circular = FALSE)
```

**Arguments:**
- `filePath`: Path to FASTA, or DNAStringSet, or BSgenome
- `is.circular`: For circular genomes (prokaryotes)

**Returns:** GRanges of ORFs with both strands

**Note:** Searches both sense (+) and antisense (-) strands.

---

### findUORFs()
Find upstream ORFs in 5' UTRs.

```r
findUORFs(fiveUTRs, fa, startCodon = startDefinition(1),
          stopCodon = stopDefinition(1), longestORF = TRUE,
          minimumLength = 0, cds = NULL, cage = NULL,
          extension = 1000, filterValue = 1,
          restrictUpstreamToTx = FALSE, removeUnused = FALSE)
```

**Arguments:**
- `fiveUTRs`: GRangesList of 5' UTRs
- `fa`: FaFile of genome
- `cds`: Optional CDS for filtering fake uORFs
- `cage`: Optional CAGE data for TSS extension
- `extension`: Bases to extend 5' UTRs upstream
- `restrictUpstreamToTx`: logical (FALSE), restrict extended leaders to not overlap upstream transcripts
- `removeUnused`: logical (FALSE), remove unused levels after reassignment

**Returns:** GRangesList of uORFs

---

### findUORFs_exp()
Find uORFs using ORFik experiment.

```r
findUORFs_exp(df, faFile = findFa(df),
              leaders = loadRegion(txdb, "leaders"),
              startCodon = startDefinition(1),
              stopCodon = stopDefinition(1),
              overlappingCDS = FALSE, save_optimized = FALSE)
              # ... additional params: longestORF, minimumLength,
              #     cage, extension, filterValue,
              #     restrictUpstreamToTx, removeUnused
              #     see ?findUORFs_exp
```

**Arguments:**
- `df`: a TxDb or ORFik experiment
- `faFile`: FaFile of genome, default `findFa(df)`
- `leaders`: GRangesList, default `loadRegion(txdb, "leaders")`
- `overlappingCDS`: logical (FALSE), include uORFs that overlap CDS
- `save_optimized`: logical (FALSE), save result to optimized folder

**Returns:** GRangesList of uORFs

---

## Codon Definitions

### startDefinition(transl_table)
NCBI genetic code start codons. Table 1 (standard): "ATG|TTG|CTG"

### stopDefinition(transl_table)
NCBI genetic code stop codons. Table 1 (standard): "TAA|TAG|TGA"

---

## Helper Functions

### longestORFs(grl)
Keep only longest ORF per unique stop codon (seqname, strand, stopcodon combination).

### makeORFNames(grl, groupByTx = TRUE)
Name ORFs as `txName_1`, `txName_2`, etc. within each transcript.
- `groupByTx`: Group output by transcript (TRUE) or by ORF (FALSE)
- Source: `R/ranges_helpers.R`

### defineTrailer(ORFranges, transcriptRanges, lengthOftrailer = 200)
Create a GRanges trailer region downstream of an ORF, restricted to transcript boundaries.
- `ORFranges`: GRanges of the ORF
- `transcriptRanges`: GRanges of the full transcript
- `lengthOftrailer`: numeric (200), max trailer length in bases

**Returns:** GRanges of the trailer region

### txNames(grl, ref = NULL, unique = FALSE)
Extract transcript names from ORF names. Uses ORFik naming convention where `ENST0909_1` yields `ENST0909`.
- `ref`: optional reference GRangesList for validation
- `unique`: logical (FALSE), return only unique names

**Returns:** character vector of transcript names

### uniqueGroups(grl)
Reduce a GRangesList to unique groups (remove identical ORFs from different isoforms).

**Returns:** GRangesList of unique ORFs

### uniqueOrder(grl)
Get unique numerical identifiers for each GRangesList element, so identical groups share the same index.

**Returns:** integer vector of unique group indices

### isOverlapping(dists)
Check if ORFs overlap with the CDS based on distance to CDS.
- `dists`: numeric vector, output of `distToCds()`
- Source: `R/sequence_features.R`

**Returns:** logical vector, TRUE where `dists < 0`

**Example:**
```r
grl <- GRangesList(tx1_1 = GRanges("1", IRanges(1, 10), "+"))
fiveUTRs <- GRangesList(tx1 = GRanges("1", IRanges(1, 20), "+"))
dists <- distToCds(grl, fiveUTRs)
isOverlapping(dists)
```

### isInFrame(dists)
Check reading frame of ORFs relative to CDS based on distance to CDS.
- `dists`: numeric vector, output of `distToCds()`
- Source: `R/sequence_features.R`

**Returns:** numeric vector: 0 = in frame, 1 = +1 shifted, 2 = +2 shifted. Computed as `(dists - 1) %% 3`.

**Example:**
```r
isInFrame(c(3, 6, 8, 11, 15))

grl <- GRangesList(tx1_1 = GRanges("1", IRanges(1, 10), "+"))
fiveUTRs <- GRangesList(tx1 = GRanges("1", IRanges(1, 20), "+"))
dists <- distToCds(grl, fiveUTRs)
isInFrame(dists)
```

### orfScore(grl, RFP, is.sorted = FALSE, weight = "score", overlapGrl = NULL, coverage = NULL, stop3 = TRUE)
Compute ORFscore based on Ribo-seq frame distribution. Positive = frame 0 dominant, negative = frame 0 not dominant.
- `is.sorted`: logical (FALSE), is grl sorted
- `weight`: column name for read weights (default `"score"`)
- `overlapGrl`: precomputed countOverlaps for speed
- `coverage`: precomputed coveragePerTiling data.table
- `stop3`: logical (TRUE), stop if any ORF has width < 3

**Returns:** data.table with columns: `ORFScores`, `frame_zero_RP`, `frame_one_RP`, `frame_two_RP`

## Related Topics
- [orf_classification.md](orf_classification.md) - uORFs, alternative ORFs
- [start_stop_codons.md](start_stop_codons.md) - Codon definitions
