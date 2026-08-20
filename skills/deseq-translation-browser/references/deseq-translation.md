# DESeq2 in a translation context

Use this reference for ordinary RNA/RFP/SSU differential expression and for
translation-derived measures such as TE, initiation, scanning, readthrough, or
regional ratios.

## Contents

- Input and identity checks
- Ordinary count models
- Paired translation-ratio models
- Normalization and dispersion
- Result contracts and interpretation
- Required validation

## Input: ORFik regional raw counts

DESeq2 requires unnormalized integer counts. With ORFik, prefer a
`SummarizedExperiment` so the counts, ranges, and experiment metadata remain
together:

```r
rna <- ORFik::countTable(
  df.rna, "mrna", type = "summarized", count.folder = "pshifted"
)
rfp <- ORFik::countTable(
  df.rfp, "cds", type = "summarized", count.folder = "pshifted"
)
```

Use the experiment's actual count-table folder. `pshifted` is appropriate only
when those tables were created from P-site-shifted reads. For custom regions,
create the count tables first and load those cached `rds`/`qs` objects. Do not
call `scoreSummarizedExperiment(..., score = "fpkm")` for DESeq input.

Before fitting, assert all of the following:

```r
counts <- SummarizedExperiment::assay(se, "counts")
stopifnot(
  is.matrix(counts),
  !anyDuplicated(rownames(counts)),
  all(is.finite(counts)),
  all(counts >= 0),
  all(counts == round(counts)),
  identical(colnames(counts), rownames(SummarizedExperiment::colData(se)))
)
```

ORFik count-table columns can be resolved by `ORFik::bamVarName(df)` or the
experiment run identifier. Never accept positional matching without checking
the observed `libtype`, condition, replicate, stage/fraction, and sample ID
against the requested experiment rows. If multiple technical libraries resolve
to one biological sample, sum raw counts and record the source libraries before
modeling.

Cache a prepared object containing:

```text
counts          integer matrix; columns named by resolved sample ID
metadata        one row per count column in identical order
annotation      one row per unique transcript ID
assay           RNA, RFP/80S, or SSU/40S
region          mrna, leaders, cds, elongating, initiation, ...
input_signature paths/sizes/mtimes or hashes of counts, metadata, annotation
```

Align rows by stable transcript ID. Add absent annotation transcripts as zero
only when a shared annotation universe is intentionally required. For a ratio
model, use the intersection of numerator and denominator rows; never align them
by row position.

## Ordinary count models

For a simple balanced experiment, use the real nuisance terms and place the
effect of interest last:

```r
colData(se)$replicate <- factor(colData(se)$replicate)
colData(se)$condition <- relevel(factor(colData(se)$condition), "control")
dds <- DESeq2::DESeqDataSet(se, design = ~ replicate + condition)
dds <- DESeq2::DESeq(dds)
res <- DESeq2::results(dds, name = "condition_treated_vs_control")
```

For a catalog containing several condition/fraction cells, combine the cells
into a group and fit one block model:

```r
md$group <- factor(make.names(paste(md$condition, md$fraction, sep = "__")))
dds <- DESeq2::DESeqDataSetFromMatrix(counts, md, ~ 0 + group)
dds <- DESeq2::DESeq(dds)
```

Extract an explicit numeric contrast over `resultsNames(dds)`:

```text
standard:              case +1, control -1
difference-in-difference:
  case/target          +1
  case/reference       -1
  control/target       -1
  control/reference    +1
```

Do not infer coefficient order. Build a named weight vector, fail on missing
coefficients, and store the human-readable effect formula in every result.

Independent RNA/RFP/SSU models may expose both raw and shrunken estimates:

```r
raw <- DESeq2::results(dds, contrast = weights)
shrunk <- DESeq2::lfcShrink(
  dds, contrast = weights, res = raw, type = "ashr", quiet = TRUE
)
```

Keep raw `log2FoldChange`, `lfcSE`, `stat`, `pvalue`, and `padj` unchanged.
Write shrunken values into separate columns. Define a primary hit once, for
example `padj < 0.05 && abs(shrunken_lfc) >= 1`, and store the thresholds.

## Differential translation and other ratios

For TE,

```text
deltaTE = (RFP_case - RFP_control) - (RNA_case - RNA_control)
```

This is an assay/component-by-condition interaction. It is not:

- DESeq2 on per-gene RFP/RNA ratios;
- the condition main effect from a combined model;
- the subtraction of two independently tested LFC tables.

All derived measures use the same model shape; only numerator and denominator
assay/region definitions change. Examples:

| Measure | Numerator | Denominator |
|---|---|---|
| TE | RFP CDS/elongating | RNA mRNA |
| leader TE | RFP leaders | RNA mRNA |
| scanning efficiency | SSU leaders | RNA mRNA |
| initiation rate | RFP CDS/elongating | SSU leaders |
| readthrough rate | RFP downstream CDS | RNA mRNA |
| leader/CDS ratio | same assay, leaders | same assay, CDS |

Record the exact ranges. Names such as `cds`, `cds_no_tis`, and `elongating`
are not interchangeable unless their coordinates are proven identical.

### Preferred paired-sample model

Use this when every biological sample has matched numerator and denominator
libraries. It is the vaccine pipeline's model.

```r
dte_design_matrix <- function(coldata) {
  mm <- model.matrix(~ 0 + sample + assay:group, coldata)
  mm <- mm[, grepl("^sample|^assayRFP:group", colnames(mm)), drop = FALSE]
  colnames(mm) <- make.names(colnames(mm))
  stopifnot(qr(mm)$rank == ncol(mm))
  mm
}
```

Construction skeleton:

```r
fit_dte_model <- function(rna, rfp, rna_reference, rfp_reference, metadata) {
  common_samples <- Reduce(intersect, list(
    colnames(rna), colnames(rfp),
    colnames(rna_reference), colnames(rfp_reference)
  ))
  common_tx <- intersect(rownames(rna), rownames(rfp))

  rna <- rna[common_tx, common_samples, drop = FALSE]
  rfp <- rfp[common_tx, common_samples, drop = FALSE]

  keep <- rowSums(rna >= 10) >= 2 & rowSums(rfp >= 10) >= 2
  rna <- rna[keep, , drop = FALSE]
  rfp <- rfp[keep, , drop = FALSE]

  md <- metadata[match(common_samples, metadata$sample_id), ]
  md$group <- factor(make.names(paste(md$condition, md$fraction, sep = "__")))
  cd <- rbind(
    transform(md, assay = factor("RNA", levels = c("RNA", "RFP"))),
    transform(md, assay = factor("RFP", levels = c("RNA", "RFP")))
  )
  cd$sample <- factor(cd$sample_id)
  rownames(cd) <- paste(cd$assay, cd$sample_id, sep = "__")

  count_matrix <- cbind(rna, rfp)
  colnames(count_matrix) <- rownames(cd)
  mm <- dte_design_matrix(cd)
  dds <- DESeq2::DESeqDataSetFromMatrix(count_matrix, cd, mm)

  DESeq2::sizeFactors(dds) <- c(
    reference_size_factors(rna_reference[, common_samples, drop = FALSE]),
    reference_size_factors(rfp_reference[, common_samples, drop = FALSE])
  )
  DESeq2::DESeq(dds, fitType = "local", betaPrior = FALSE)
}
```

The contrast is applied only to the `assayRFP.group*` coefficients. A standard
case-control DTE contrast is `RFP:case - RFP:control`; a fraction
difference-in-difference uses the four weights listed above.

### Replicate-blocked alternative

Use this when numerator and denominator are matched through replicate blocks
but not represented by one stable biological sample ID:

```r
~ replicate + component + replicate:component +
    condition + component:condition
```

Set reference levels explicitly:

```r
component <- factor(component, c("denominator", "numerator"))
condition <- factor(condition, c("control", "case"))
```

Then extract the exact interaction from `resultsNames(dds)`, for example
`componentnumerator.conditioncase`. The `replicate:component` term absorbs a
replicate-specific baseline numerator/denominator ratio that would otherwise
inflate shared dispersion.

Do not combine the paired-sample and replicate-blocked parameterizations. Pick
the one matching the experiment's actual pairing and verify full rank.

## Normalization and dispersion

Estimate size factors separately by assay/fraction on a stable reference
region, cache them by sample ID, and reuse them across every regional model:

| Assay | Default reference |
|---|---|
| RNA | whole mRNA |
| RFP/80S | elongating CDS or CDS excluding TIS |
| SSU/40S | leaders |

```r
reference_size_factors <- function(counts, min_count = 10L, min_samples = 2L) {
  keep <- rowSums(counts >= min_count) >= min_samples
  if (!any(keep)) stop("No features pass reference size-factor filtering")
  DESeq2::estimateSizeFactorsForMatrix(counts[keep, , drop = FALSE])
}
```

Never let DESeq2 estimate one median-ratio normalization across RNA and RFP or
across RNA and SSU. Their count distributions and library preparations differ.

Use `fitType = "local"` for the pooled interaction model. In the validated
Sushma data, a parametric mean-dispersion trend was over-conservative because
the two components were roughly 19-fold apart in normalized mean. A local-fit
failure is a reason to inspect the model. A fallback result is not accepted
until the calibration and permutation gates below pass.

Do not shrink the interaction LFC. `lfcShrink()` leaves its p-values unchanged
but can collapse derived-effect estimates near zero, making effect thresholds
and volcano plots misleading. Report the raw MLE, Wald statistic, p-value, and
adjusted p-value.

## Result contracts

Independent-assay result:

```text
tx_id, baseMean, log2FoldChange, lfcSE, stat, pvalue, padj,
log2FoldChange_shrunk, lfcSE_shrunk,
padj_significant, primary_hit,
experiment, stage, contrast_group, contrast_id, effect_formula, analysis_id
```

DTE result combines matched independent and interaction statistics:

```text
tx_id,
rna.{baseMean,log2FoldChange,lfcSE,stat,pvalue,padj,
     log2FoldChange_shrunk,lfcSE_shrunk,padj_significant,primary_hit},
rfp.{same fields},
dte.{baseMean,log2FoldChange,lfcSE,stat,pvalue,padj,
     padj_significant,large_effect,priority_hit,tested,not_tested_reason},
Regulation, method_version, analysis_role,
experiment, stage, contrast_group, contrast_id, effect_formula, analysis_id
```

Join annotation after fitting. Preserve rows absent from the interaction model
with `dte.tested = FALSE` and an explicit reason such as
`insufficient_two_component_support`.

Use independent shrunken RNA/RFP effects plus the raw DTE test to classify
`translation-driven`, `buffered`, `intensified`, `forwarded`, `inverse`, and
`no clear change`. Keep classification rules and colors centralized.

## Candidate tiers

- Formal discovery: `padj < 0.05`; report raw DTE effect size.
- Priority hit: formal discovery plus the configured absolute LFC threshold.
- Exploratory target fishing may use nominal p-value, minimum raw LFC, count
  support in both conditions, and replicate-direction agreement. Label it
  exploratory; it is not FDR controlled.
- Sparse SSU or narrow-window measures remain exploratory unless their own
  empirical-FDR evidence supports a stronger claim.

## Required validation

After any model change:

1. Check prepared objects, unique IDs, sample order, factor levels, coefficient
   names, and `qr(model.matrix)$rank`.
2. Confirm size factors are finite, positive, assay-specific, and traceable to
   the chosen reference region.
3. Confirm the exported DTE LFC equals a fresh explicit interaction contrast.
4. Inspect the finite DTE Wald statistics. Their MAD-derived scale should be
   approximately one; use a project-calibrated guard such as `[0.9, 1.3]`.
5. Flip condition labels inside one replicate block, refit every derived
   measure, and calculate `null_hits / real_hits`. Fail formal measures above
   the project's empirical-FDR budget; list known sparse measures separately.
6. Compare replicate-specific ratio directions on model-selected hits and on a
   magnitude-matched background set.
7. Validate result schemas, threshold flags, plots, and nonempty files.

Do not use a historical hit count as the only regression test. The important
guards are correct coefficient extraction, calibrated statistics, and a clean
permutation null.

## Primary documentation

- [DESeq2 vignette](https://bioconductor.org/packages/release/bioc/vignettes/DESeq2/inst/doc/DESeq2.html)
- [ORFik manual](https://www.bioconductor.org/packages/release/bioc/manuals/ORFik/man/ORFik.pdf)
- [deltaTE interaction protocol](https://pmc.ncbi.nlm.nih.gov/articles/PMC9285699/)
