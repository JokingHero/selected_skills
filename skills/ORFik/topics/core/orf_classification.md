# ORF Classification

Classification and filtering of different ORF types.

## Source Files
- `R/RiboORFs_detect_and_classify.R` - Ribo-seq ORF detection, classification, and loading
- `R/ORFs_annotations.R` - Annotation overlap helpers
- `R/uORF_helpers.R` - uORF specific functions

## ORF Types

| Type | Description | Detection |
|------|-------------|-----------|
| uORF | Upstream ORF in 5' UTR, not overlapping CDS | `findUORFs()` / `categorize_ORFs()` |
| uoORF | Upstream ORF overlapping into CDS | `findUORFs_exp(overlappingCDS=TRUE)` / `categorize_ORFs()` |
| annotated | The annotated CDS for that transcript | `categorize_ORFs()` |
| NTE | N-terminal extension (upstream start, same stop as CDS) | `categorize_ORFs()` |
| NTT | N-terminal truncation (downstream start, same stop as CDS) | `categorize_ORFs()` |
| CTT | C-terminal truncation (same start as CDS, earlier stop) | `categorize_ORFs()` |
| CTE | C-terminal extension / readthrough (same start as CDS, later stop) | `categorize_ORFs()` |
| internal | ORF starting inside CDS, ending before CDS ends | `categorize_ORFs()` |
| doORF | Downstream ORF overlapping CDS (start in CDS, end in 3' UTR) | `categorize_ORFs()` |
| dORF | Downstream ORF in 3' UTR, not overlapping CDS | `categorize_ORFs()` |
| ncORF | Any ORF on a transcript without a defined CDS | `categorize_ORFs()` |
| Ribo-ORF | Translation evidence from Ribo-seq | `detect_ribo_orfs()` |

## Classification Functions

### valid_orf_categories()
Returns the vector of all valid ORF category strings. *(internal)*

```r
valid_orf_categories()
# c("uORF", "uoORF", "annotated", "NTE", "NTT", "CTT",
#   "CTE", "internal", "doORF", "dORF", "ncORF", "a_error", "all")
```

### categorize_ORFs(orfs_unl, groupings, cds, mrna, verbose = TRUE)
Assign ORF type categories to each ORF based on its position relative to the annotated CDS. *(internal)*

**Arguments:**
- `orfs_unl`: IRanges of ORF coordinates (in transcript space)
- `groupings`: integer vector mapping each ORF to its transcript index in mrna
- `cds`: GRangesList of annotated CDS
- `mrna`: GRangesList of full transcripts
- `verbose`: logical (TRUE), print table of category counts

**Returns:** character vector of ORF type labels (one per ORF)

## uORF Functions

### uORFSearchSpace()
Create search space for uORF detection.

```r
uORFSearchSpace(fiveUTRs, cage = NULL, extension = 1000,
                filterValue = 1, restrictUpstreamToTx = FALSE,
                removeUnused = FALSE, cds = NULL)
```

### filterUORFs(uorfs, cds) *(internal)*
Filter out non-uORFs (those within CDS, sharing start/stop with CDS, or starting inside CDS).

## Ribo-ORF Detection

### detect_ribo_orfs()
Detect actively translated ORFs from Ribo-seq data. Finds all candidate ORFs on mRNA, categorizes them, filters by read counts, then predicts translation status using coverage, ORFscore, and start site reads.

```r
detect_ribo_orfs(df, out_folder, ORF_categories_to_keep,
                 prefix_result = paste(c(ORF_categories_to_keep, ...), collapse = "_"),
                 export_metrics_table = TRUE,
                 minimum_reads_ORF = 10, minimum_reads_start = 3)
                 # ... additional params: mrna, cds, libraries,
                 #     orf_candidate_ranges, orfs_gr,
                 #     longestORF, startCodon, stopCodon, minimumLength
                 #     see ?detect_ribo_orfs
```

**Arguments:**
- `df`: ORFik experiment
- `out_folder`: directory to save output files
- `ORF_categories_to_keep`: character vector, subset of `valid_orf_categories()` (e.g. `c("uORF", "uoORF", "annotated", "NTE")`)
- `prefix_result`: output file prefix name
- `export_metrics_table`: logical (TRUE), export prediction statistics table
- `minimum_reads_ORF`: numeric (10), min reads over whole ORF
- `minimum_reads_start`: numeric (3), min reads at start site

**Returns:** `invisible(NULL)`. All results saved to disk as RDS files (`_candidates.rds`, `_prediction.rds`, `_prediction_table.rds`).

**Example:**
```r
df <- ORFik.template.experiment()
df <- df[df$libtype == "RFP",][c(1,2),]
result_folder <- riboORFsFolder(df, tempdir())
detect_ribo_orfs(df, result_folder, c("uORF", "uoORF", "annotated", "NTE"))
```

---

### riboORFs()
Load previously computed Ribo-ORF prediction results from disk.

```r
riboORFs(df, type = "table", folder = riboORFsFolder(df))
```

**Arguments:**
- `df`: ORFik experiment
- `type`: what to load. One of:
  - `"table"` - prediction statistics data.table
  - `"ranges_candidates"` - GRangesList of candidate ORFs
  - `"ranges_predictions"` - GRangesList of predicted (TRUE) ORFs only
  - `"predictions"` - list of logical vectors (TRUE/FALSE per candidate)
- `folder`: base folder with computed results

**Returns:** data.table, GRangesList, or list of logical vectors depending on `type`

**Example:**
```r
table <- riboORFs(df[1,], type = "table", result_folder)
sum(table$predicted)  # How many were predicted as Ribo-seq ORFs

predicted_gr <- riboORFs(df[1,], type = "ranges_predictions", result_folder)
```

---

### riboORFsFolder(df, parrent_dir = resFolder(df))
Define the output folder path for Ribo-ORF prediction results.

## Classification Criteria

### Disengagement Score

Ratio of RPFs over ORF to RPFs downstream to transcript end (pseudo-count of 1 added).

```r
disengagementScore(grl, RFP, GtfOrTx, RFP.sorted = FALSE,
                   weight = 1L, overlapGrl = NULL)
```

- `GtfOrTx`: TxDb or GRangesList of transcripts (required, 3rd positional param)

### Ribosome Release Score

RPFs over ORF vs RPFs over 3' UTR, normalized by lengths. Optionally normalized by RNA.

```r
ribosomeReleaseScore(grl, RFP, GtfOrThreeUtrs, RNA = NULL,
                     weight.RFP = 1L, weight.RNA = 1L,
                     overlapGrl = NULL)
```

- `GtfOrThreeUtrs`: TxDb (extracts 3' UTRs) or GRangesList of 3' UTRs
- `RNA`: optional RNA-seq reads for normalization
- `weight.RFP`: weight column for RFP reads
- `weight.RNA`: weight column for RNA reads

### Ribosome Stalling Score

RPFs over stop codon vs RPFs over entire ORF, normalized by lengths.

```r
ribosomeStallingScore(grl, RFP, weight = 1L, overlapGrl = NULL)
```

## Related Topics
- [orf_detection.md](orf_detection.md) - Finding ORFs
- [../riboseq/features.md](../riboseq/features.md) - Ribo-seq features
