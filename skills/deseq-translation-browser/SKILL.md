---
name: deseq-translation-browser
description: Build or audit DESeq2 workflows for RNA-seq, Ribo-seq, TCP-seq, translation-derived ratios, GSEA/ORA follow-ups, and the standardized interactive DESeq browser. Use when work starts from ORFik countTables or compatible raw-count SummarizedExperiments. Do not use for upstream alignment, P-site inference, or ORF discovery alone.
---

# DESeq Translation Browser

Build a validated chain from raw regional counts to differential results, pathway
analysis, and a self-contained interactive browser. Inspect the project's
experiment metadata, contrasts, annotations, and existing output conventions
before adapting any template.

## Route the task

- For DESeq2, DTE, regional ratios, or ORFik `countTable` work, read
  [references/deseq-translation.md](references/deseq-translation.md).
- For GSEA or ORA follow-ups, read
  [references/enrichment.md](references/enrichment.md).
- For browser generation or changes, read
  [references/browser.md](references/browser.md), then copy
  [assets/deseq-browser](assets/deseq-browser) into the target project and
  adapt `project_adapter.R`.
- For an end-to-end request, read the references in that order.

## Invariants

- Give DESeq2 raw, unnormalized counts. Never fit precomputed TE or other
  ratios.
- Test a translation ratio as the numerator-by-condition interaction in one
  pooled numerator/denominator model. A condition main effect is not deltaTE.
- Estimate size factors inside each assay/fraction on a stable reference
  region, then reuse them for regional models. Do not normalize dissimilar
  components as one library pool.
- Keep raw interaction LFCs for DTE and other derived measures. Do not apply
  `lfcShrink()` to them.
- Rank GSEA by the signed raw Wald statistic. Give ORA the exact tested-gene
  universe and split hits by effect direction.
- Treat sparse SSU/narrow-window measures as exploratory unless calibration
  and a label-permutation null demonstrate acceptable empirical FDR.
- The browser reads finished results and fits no model. Preserve its payload
  validation, labeling, export, color precedence, exclusion, and pathway
  integration when adapting it.

## Completion gates

Before reporting completion:

1. Verify count-column and sample-metadata order, factor levels, coefficient
   names, and model-matrix rank.
2. Validate output schemas and unique gene/transcript identifiers.
3. Check Wald-statistic calibration and run a label-permutation null after any
   derived-model change.
4. Validate every enrichment branch or record an explicit empty/skip status.
5. Render the browser from a representative contrast and verify a nonempty,
   self-contained HTML carrying the configured version marker.
