# Experiment Setup Workflow

The ORFik `experiment` class is the central data structure linking NGS libraries (BAM/BED/OFST files), reference annotations (GTF/TxDb), and genome sequences (FASTA).

## 1. Creating an Experiment

Instead of managing file paths manually, use `create.experiment()` to auto-detect libraries in a directory and create a template.

```R
dir <- "path/to/my/bam/files"
exper_name <- "my_riboseq_study"
txdb_path <- "path/to/annotation.gtf"
fa_path <- "path/to/genome.fasta"

template <- create.experiment(
  dir = dir, 
  exper = exper_name, 
  txdb = txdb_path,
  fa = fa_path, 
  organism = "Homo sapiens",
  libtype = "auto", 
  stage = "auto", 
  rep = "auto",
  condition = "auto"
)
```
This function detects patterns like `SRR`, `rep1`, `WT`, `RFP` in your filenames to guess library metadata.

## 2. Loading and Saving

Once created, you can read the experiment into your R session:

```R
df <- read.experiment(template)
```
By default, `create.experiment()` saves the CSV template to `ORFik::config()["exp"]`. Next time, you can just call `read.experiment("my_riboseq_study")`.

## 3. Utilizing the Experiment

Once loaded, you can quickly retrieve file paths and subset the experiment:
```R
# Get all RFP (Ribo-seq) libraries
df_rfp <- df[df$libtype == "RFP", ]

# Get paths to the P-site shifted files
filepath(df_rfp, type = "pshifted")
```