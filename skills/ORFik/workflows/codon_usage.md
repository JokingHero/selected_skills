# Codon Usage Workflow

This workflow describes how to calculate and visualize codon usage and codon bias, particularly from Ribo-seq experiments.

## 1. Single Library Codon Usage

To calculate the relative usage of codons for a specific set of reads (e.g., from a single Ribo-seq library):

```R
# Load regions
cds <- loadRegion(df, "cds")
mrna <- loadRegion(df, "mrna")
faFile <- findFa(df)

# Get filtered table (e.g., to only include highly translated genes)
filter_table <- assay(countTable(df, type = "summarized")[names(cds)])

# Calculate codon usage for single set of reads
res <- codon_usage(
  reads = reads, 
  cds = cds, 
  mrna = mrna, 
  faFile = faFile,
  filter_table = filter_table, 
  min_counts_cds_filter = 10
)
```

## 2. Experiment-Wide Codon Usage

When you have a full ORFik `experiment`, you can compute codon usage across multiple libraries simultaneously. This is often done using the P-site shifted reads.

```R
# Output libraries as a list of GRanges/GAlignments
reads_list <- outputLibs(df, type = "pshifted", output.mode = "list")

# Calculate codon usage across the experiment
res_exp <- codon_usage_exp(
  df = df, 
  reads = reads_list,
  min_counts_cds_filter = 10
)
```

## 3. Visualization

You can visualize the codon usage results using `codon_usage_plot()`:

```R
# Plot the experimental codon usage
codon_usage_plot(res_exp, monospace_font = FALSE)
```