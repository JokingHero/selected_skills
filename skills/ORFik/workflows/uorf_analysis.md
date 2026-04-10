# uORF Analysis Workflow

This workflow describes how to find and characterize Upstream Open Reading Frames (uORFs) using ORFik.

## 1. Finding uORFs

You can search for uORFs across transcript leaders.

### Method 1: Explicit ranges
If you have explicit 5' UTRs (`fiveUTRs`) and a genome sequence (`fa`), you can use `findUORFs()`:

```R
findUORFs(fiveUTRs, fa, startCodon = startDefinition(1),
          stopCodon = stopDefinition(1), longestORF = TRUE)
```

### Method 2: From an Experiment
For a streamlined approach based on an ORFik `experiment`, use `findUORFs_exp()`:

```R
df <- read.experiment("my_experiment")
# Optionally extend 5' leaders by 1000 bases (useful for yeast)
uorfs <- findUORFs_exp(df, extension = 1000, overlappingCDS = FALSE)
```

## 2. Detecting Actively Translated Ribo-ORFs

To find which uORFs are actually translated, use `detect_ribo_orfs()` which integrates Ribo-seq data to filter candidates by read coverage and ORFscore.

```R
# Assuming df is your Ribo-seq experiment
detect_ribo_orfs(
  df,
  out_folder = "results/ribo_orfs",
  ORF_categories_to_keep = c("uORF", "uoORF")
)
```
This function will output the translated uORFs (and overlapping uoORFs) based on your thresholds.