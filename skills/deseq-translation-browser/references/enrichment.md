# GSEA and ORA follow-ups

Use this reference after the differential-result tables pass their model
validation. Keep enrichment as a separate stage: it consumes result tables and
never refits DESeq2.

## Contents

- Input adaptation
- Ranked GSEA
- Directional ORA
- GO, KEGG, and MSigDB backends
- Stable outputs, caching, plots, and validation
- Browser contributor mapping

## One input adapter for every analysis

Map each result type into the same fields:

```r
analysis_columns <- function(analysis_id) {
  if (startsWith(analysis_id, "dte_")) {
    list(lfc = "dte.log2FoldChange", stat = "dte.stat",
         padj = "dte.padj", hit = "dte.priority_hit")
  } else {
    list(lfc = "log2FoldChange_shrunk", stat = "stat",
         padj = "padj", hit = "primary_hit")
  }
}
```

The Wald statistic always comes from the raw DESeq2 result. The effect column
may be shrunken for an independently fitted assay but is the raw interaction
MLE for DTE.

`prepare_pathway_input()` must:

1. Read exactly one contrast/analysis result and validate its metadata.
2. Remove synthetic vaccine/IVT/reporters unless the requested gene-set
   database explicitly contains them.
3. Require a nonempty stable gene ID and finite LFC/Wald statistic.
4. Reject duplicated host gene IDs. If transcript-level results are intended,
   define and record a deterministic transcript-to-gene collapse before this
   stage.
5. Produce a decreasing named Wald-statistic vector for GSEA.
6. Produce up/down hit vectors from the stored hit flag and LFC sign.
7. Use every retained/tested gene as the ORA universe.
8. Carry experiment, species, contrast, effect formula, analysis ID, source
   path, and source signature into downstream results.

Skeleton:

```r
prepare_pathway_input <- function(result, columns, meta) {
  required <- c("gene_id", "entrez_id", columns$lfc, columns$stat,
                columns$padj, columns$hit)
  stopifnot(all(required %in% names(result)))

  dt <- result[feature_type == "Host" & nzchar(gene_id)]
  dt[, `:=`(
    pathway_lfc = as.numeric(get(columns$lfc)),
    pathway_stat = as.numeric(get(columns$stat)),
    pathway_padj = as.numeric(get(columns$padj)),
    pathway_hit = as.logical(get(columns$hit))
  )]
  dt <- dt[is.finite(pathway_lfc) & is.finite(pathway_stat)]
  stopifnot(!anyDuplicated(dt$gene_id))
  setorder(dt, -pathway_stat, gene_id)

  ranked_dt <- dt[pathway_stat != 0]
  ranked <- setNames(ranked_dt$pathway_stat, ranked_dt$gene_id)
  list(
    data = dt,
    ranked = ranked,
    hits = list(
      up = dt[pathway_hit & pathway_lfc > 0, gene_id],
      down = dt[pathway_hit & pathway_lfc < 0, gene_id]
    ),
    universe = dt$gene_id,
    ranking_metric = "wald_stat",
    meta = meta
  )
}
```

Do not silently drop untested genes into the ORA universe. The universe is the
set that could have become a hit under the same filtering and identifier rules.

## Ranked GSEA

Rank by the signed raw Wald statistic:

```text
ranking score = estimated effect / its standard error
```

This retains direction, uses uncertainty, avoids an arbitrary significance
cutoff, and avoids ties introduced by shrunken derived LFCs. Never rank by
adjusted p-value or unsigned `-log10(p)`.

Required behavior:

- Sort decreasing and remove zero/non-finite statistics.
- Use stable gene IDs appropriate to the gene-set collection.
- Set a deterministic seed.
- Use explicit minimum/maximum gene-set sizes.
- Run with a permissive backend cutoff so the full result can be written, then
  apply the project FDR threshold for plots/browser shortlists.
- Retain normalized enrichment score, direction, adjusted p-value, and leading
  edge/core enrichment membership.

## Directional ORA

Run ORA separately for `up` and `down` priority hits. Do not combine signs.
Pass the exact mapped tested-gene universe to the backend.

Use a soft skip when the hit list is too small, for example fewer than five
mapped genes. Record `skipped_too_few_genes`; an undersized biological branch
is not a pipeline failure.

ORA based on nominal/exploratory candidates must be labeled exploratory in its
metadata and presentation. Prefer full-rank GSEA for general interpretation.

## Backends and identifiers

Centralize species resources:

```text
species key -> scientific name, OrgDb package, KEGG code,
               MSigDB database species and collections
```

Defaults used by the vaccine pipeline:

| Database | Gene IDs | Human | Mouse |
|---|---|---|---|
| GO | Ensembl | `org.Hs.eg.db` | `org.Mm.eg.db` |
| KEGG | Entrez/NCBI | `hsa` | `mmu` |
| MSigDB | Ensembl | native HS: H/C2/C5 | native MM: MH/M2/M5 |

Check the installed `msigdbr` collections instead of assuming a collection
still exists. Record both package and returned database versions.

### GO

Run BP, CC, and MF explicitly. Avoid an extra `ALL` pass unless it serves a
declared purpose; it often duplicates ontology-specific terms under a different
multiple-testing correction.

```r
clusterProfiler::gseGO(
  geneList = input$ranked,
  OrgDb = orgdb,
  keyType = "ENSEMBL",
  ont = ontology,
  minGSSize = 10, maxGSSize = 500,
  eps = 0, pvalueCutoff = 1,
  verbose = FALSE, seed = TRUE
)
```

For ORA use `enrichGO(..., universe = input$universe, readable = TRUE)` and
retain the original ID mapping needed by the browser.

### KEGG

Map Ensembl genes to Entrez once. When several source genes map to one Entrez
ID for GSEA, retain the row with the greatest absolute Wald statistic, breaking
ties by stable gene ID. Sort the final named vector decreasing.

Use the mapped universe for `enrichKEGG()`. Check the mapped hit count before
calling the backend, because an adequate Ensembl list can become undersized
after mapping.

### MSigDB

Retrieve native-species sets with `msigdbr`, then build `TERM2GENE` from
collection name and Ensembl gene ID. Run each collection separately so the
collection/category survives in the result and browser filters.

```r
clusterProfiler::GSEA(
  geneList = input$ranked,
  TERM2GENE = sets[, .(term = gs_name, gene = ensembl_gene)],
  minGSSize = 10, maxGSSize = 500,
  eps = 0, pvalueCutoff = 1,
  verbose = FALSE, seed = TRUE
)
```

Use `clusterProfiler::enricher()` with the same `TERM2GENE` and exact universe
for MSigDB ORA.

## Branch matrix and execution

For every selected contrast and analysis:

```text
GSEA x {GO, KEGG, MSigDB} x ranked
ORA  x {GO, KEGG, MSigDB} x {up, down}
```

Each branch has a unique key:

```text
contrast_group, contrast_id, analysis_id, method, database, direction
```

Run branches independently so one backend failure is recorded without losing
completed work. A top-level run fails after recording all attempted branches if
any selected branch has status `failed`.

## Results and manifests

Every result must contain backend fields plus:

```text
experiment, stage, species, contrast_group, contrast_id, effect_formula,
analysis_id, method, database, direction, rank_metric,
tier, cohort_flag, source_signature,
clusterprofiler_version, msigdbr_version, msigdb_version
```

Minimum GSEA fields:

```text
ID, Description, enrichmentScore, NES, pvalue, p.adjust,
core_enrichment, direction
```

Minimum ORA fields:

```text
ID, Description, Count, pvalue, p.adjust, geneID, direction
```

Write a manifest row even for an empty or skipped branch:

```text
n_input_genes, n_hits, n_terms, status, path,
source_path, source_signature, ranking_metric,
parameter_signature, error, updated_at
```

Allowed successful terminal statuses are:

```text
complete, complete_empty, reused, skipped_too_few_genes
```

Cache reuse requires both source and parameter signatures. Include thresholds,
gene/set size limits, package versions, database versions, and the enrichment
implementation hash in the parameter signature.

## Static plots

Filter to significant terms only for presentation. Plot at most the configured
top N per ontology/collection/direction panel.

- GSEA: horizontal bars at NES; use semantic up/down colors.
- ORA: horizontal bars at gene count; fill by `-log10(padj)`.
- Derive width from label length and height from term count.
- Write both high-resolution PNG and vector PDF/SVG according to project
  conventions.
- Record every output path and result signature in a plot manifest.

## Browser contributor mapping

The browser must highlight the genes that actually contributed to a pathway:

- GSEA GO/MSigDB: split `core_enrichment` and map Ensembl gene IDs.
- GSEA KEGG: split `core_enrichment` and map Entrez IDs.
- ORA GO may contain readable symbols; map symbols and aliases back to stable
  gene IDs.
- ORA KEGG: map Entrez IDs.
- ORA MSigDB: map the identifier used in `TERM2GENE`.

Record `member_total` and `member_mapped`. Keep a pathway only if at least one
member maps to the browser's zero-based gene dictionary. Never display a count
without indicating partial mapping.

## Validation

Validate:

1. Exactly the expected branch count per contrast/analysis.
2. Unique manifest keys and valid terminal statuses.
3. Required result fields and metadata equal to the source contrast.
4. `pvalue`/`p.adjust` are missing or within `[0, 1]`.
5. GSEA direction equals the sign of NES; ORA direction equals its branch.
6. Every result records `rank_metric = "wald_stat"`.
7. Completed plots exist and are nonempty; empty branches have an explicit skip
   status rather than missing files.
8. Browser contributor indices are unique, mapped, and in range.

## Primary documentation

- [clusterProfiler manual](https://bioconductor.org/packages/release/bioc/manuals/clusterProfiler/man/clusterProfiler.pdf)
- [msigdbr reference](https://igordot.github.io/msigdbr/reference/index.html)
