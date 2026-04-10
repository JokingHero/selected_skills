# Differential Translation Efficiency (DTEG) Workflow

This guide explains how to analyze Translation Efficiency (TE) and perform differential expression analysis between conditions.

## 1. DTEG Analysis

The `DTEG.analysis()` function utilizes DESeq2 to identify differentially translated genes by comparing Ribo-seq (translation) against RNA-seq (transcription).

```R
# Load experiments
df.rfp <- read.experiment("riboseq_experiment")
df.rna <- read.experiment("rnaseq_experiment")

# Perform DTEG analysis
# The target contrast is the first column in the design
dt <- DTEG.analysis(df.rfp, df.rna,
                    target.contrast = design(df.rfp)[1],
                    p.value = 0.05)
```
This will fit 3 models: TE, Ribo-seq, and RNA-seq. It outputs a data table with log fold changes and adjusted p-values.

## 2. Calculating TE Directly

If you just need a table of Translation Efficiency values (RFP/RNA ratio) rather than a full differential analysis, use `te.table()`:

```R
te_data <- te.table(df.rfp, df.rna, filter.rfp = 1, filter.rna = 1)
```
This computes the FPKM over CDS for Ribo-seq and mRNA for RNA-seq and returns the translation efficiency.