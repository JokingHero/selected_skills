# Coverage and Visualization Workflow

Extracting and visualizing read coverage is a fundamental part of Ribo-seq analysis, particularly for checking periodicity around start/stop codons.

## 1. Extracting Coverage per Tiling

To get the read coverage across a specific set of genomic regions (like CDS or ORFs), use `coveragePerTiling()`:

```R
# Load CDS regions and RFP reads
cds <- loadRegion(df, "cds")
rfp_reads <- readBam("path/to/riboseq.bam")

# Extract coverage
cov <- coveragePerTiling(
  grl = cds, 
  reads = rfp_reads, 
  as.data.table = TRUE,  # Useful for downstream visualization
  withFrames = TRUE      # Includes reading frame information
)
```

## 2. Creating Coverage Heatmaps

To visualize the distribution of read lengths around specific features (e.g., TSS or Start codons), use `coverageHeatMap()`. This is particularly useful for P-site shifted data.

```R
# Assuming `coverage` is a pre-calculated data.table of coverage counts
# centered around a specific site (like the start codon)

coverageHeatMap(
  coverage = coverage, 
  scoring = "zscore", 
  addFracPlot = TRUE, 
  xlab = "Position relative to start site",
  ylab = "Protected fragment length"
)
```
This generates a heatmap where the x-axis represents the genomic position, the y-axis represents the read length, and color intensity represents the normalized read count.