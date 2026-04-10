# Ribo-seq Pipeline Workflow

This guide covers the end-to-end Ribo-seq pipeline in ORFik, from raw FASTQ files to feature computation.

## 1. Alignment and Preprocessing

The primary entry point for alignment is `STAR.align.folder`. This function handles adapter trimming, quality filtering, and mapping to the genome.

```R
# Setup your input/output directories and index
STAR.align.folder(
  input.dir = fastq.input.dir,
  output.dir = bam.output.dir,
  index.dir = index,
  paired.end = FALSE,
  steps = "tr-ge" # Trim and align to genome
)
```

## 2. Quality Control (QC)

Once you have your alignment files (BAM or OFST/BEDOC), generate a comprehensive QC report using `ORFikQC`.

```R
df <- read.experiment("my_experiment")
ORFikQC(df)
```
This will produce correlation plots, meta-coverage plots, and statistics for leader, CDS, and trailer regions.

## 3. P-site Shifting

Ribo-seq reads represent the footprint of the ribosome. We must shift the read alignments to the exact P-site (the catalytic center).

```R
shiftFootprintsByExperiment(df)
```

## 4. Feature Computation

Once the data is aligned and shifted, compute predictive features (like Kozak score, FLOSS, entropy, etc.) for your ORFs using `computeFeatures`.

```R
# load transcript annotation and features
txdb <- loadTxdb(df)
ORFs <- loadRegion(txdb, "cds") 

# RFP data from the shifted experiment
RFP <- countTable(df, "cds", type = "summarized")
features <- computeFeatures(ORFs, RFP, Gtf = txdb)
```