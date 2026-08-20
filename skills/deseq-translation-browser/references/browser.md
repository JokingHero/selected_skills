# Interactive DESeq browser

Use the supplied browser as a stable presentation layer over finished DESeq2
and enrichment tables. It fits no model and recalculates no statistics.

## Install and adapt

Copy all four files from `assets/deseq-browser/` into the target project:

```text
browser.R              payload construction, validation, cache, HTML render
project_adapter.R      project paths, species resources, thresholds, colors
deseq_browser.js       controls, plots, selection, labels, export
deseq_browser.css      layout and visual system
```

Normally edit only `project_adapter.R`. Change the other three only when the
browser behavior or result contract must change. Run:

```bash
DESEQ_BROWSER_PROJECT=/absolute/project/path Rscript path/to/browser.R
```

Set `DESEQ_BROWSER_FORCE=1` to bypass cache reuse. A project may point to a
different adapter with `DESEQ_BROWSER_ADAPTER=/absolute/project_adapter.R`.
The runtime needs `data.table`, `AnnotationDbi`, `GO.db`, `htmltools`,
`htmlwidgets`, `plotly`, Pandoc for self-containment, and the configured OrgDb
package when pathway alias mapping needs it.

## Project adapter contract

Set `browser_config` before the helper functions are sourced. The required
values are validated by `validate_browser_adapter()`:

```text
version, regions, padj_threshold, lfc_threshold,
go_min_genes, pathway_top_n, pathway_databases,
contrast_catalog,
annotation_path(species), gene_group_path(species),
result_path(contrast, analysis_id),
pathway_manifest_path(experiment),
browser_manifest_path(experiment), output_path(contrast),
orgdb_package(species),
highlight_colors, regulation_colors, gene_group_colors, go_panels
```

Keep `version` stable for compatible output and increment it after a payload or
behavior change. Highlight colors must be unique uppercase-compatible
six-digit hex colors. Region names become analysis IDs `rfp_<region>` and
`dte_<region>`.

The contrast catalog requires:

```text
experiment, species, stage, contrast_group, contrast_id
```

Optional `enabled` filters rows. Optional `effect_formula` is shown verbatim;
otherwise the contrast ID is used. One experiment must map to one species.

## Input schemas

Every result file must have unique `tx_id` rows plus mapping fields used by
pathways:

```text
gene_id, gene_symbol, entrez_id
```

`rna_mrna` and every `rfp_<region>` require:

```text
tx_id, baseMean, log2FoldChange, lfcSE, stat, pvalue, padj,
log2FoldChange_shrunk, lfcSE_shrunk, primary_hit, padj_significant
```

Every `dte_<region>` requires the same independent fields under `rna.` and
`rfp.` prefixes, plus:

```text
dte.baseMean, dte.log2FoldChange, dte.lfcSE, dte.stat,
dte.pvalue, dte.padj, dte.priority_hit, dte.padj_significant,
dte.large_effect, dte.tested, dte.not_tested_reason, Regulation
```

`Regulation` values must exactly match `regulation_colors`. The default levels
are `not tested`, `no clear change`, `forwarded`, `translation-driven`,
`buffered`, `intensified`, and `inverse`. DTE estimates are raw interaction
MLEs; the nested RNA/RFP estimates are the independently fitted, shrunken LFCs
used on the scatter axes.

Annotation requires unique `tx_id`, `gene_id`, and `gene_symbol`. Optional
columns are:

```text
gene_description, biotype, feature_type,
GO, GO_BP_terms, GO_CC_terms, GO_MF_terms, KEGG_pathways
```

Separate multiple values with `; `. `GO` contains GO IDs used for searchable
membership. `feature_type` defaults to `Host`; if absent, boolean `is_vaccine`
and `is_ivt` are recognized. The optional gene-group table requires `tx_id`,
`group`, and optional `matched`; missing group colors use the highlight
palette.

## Enrichment manifest contract

The browser expects the full branch matrix described in `enrichment.md`.
Manifest keys are:

```text
contrast_group, contrast_id, analysis_id, method, database, direction
```

It also reads `status`, `path`, and `source_signature`. A completed branch is
accepted only when its source signature equals the current differential-result
signature and its file exists. Successful statuses are `complete`, `reused`,
`complete_empty`, and `skipped_too_few_genes`; missing, stale, and failed
branches produce an explicit partial-results banner.

GSEA files require `ID`, `Description`, `p.adjust`, `direction`, `NES`, and
`core_enrichment`. ORA files require `ID`, `Description`, `p.adjust`,
`direction`, `Count`, and `geneID`. GO may add `ontology`; MSigDB may add
`category`. Only significant top terms are embedded. Contributor tokens are
mapped to zero-based browser gene indices, and partial mapping is displayed.

## Required interaction behavior

Preserve these behaviors when adapting or extending the browser:

- Tabs switch DTEG, RFP, and RNA metrics without loading another page. Regions
  switch all regional RFP/DTE inputs. RNA and RFP have volcano and MA views;
  DTEG is the RNA-versus-RFP LFC scatter with equality and zero guides.
- Hover shows annotation, raw estimates, shrunken estimates where valid,
  significance/effect flags, testing status, and DTE regulation.
- Clicking a point toggles a permanent gene label. `Top 15` uses the same
  directional ranking rule as static plots. Labels repel, can be dragged, and
  retain meaningful placement after zoom or relayout; `Clear` removes them.
- Color and exclusion pickers search genes, curated groups, GO terms, and the
  currently compatible pathway results. A selected pathway acts on its mapped
  contributors, not every gene annotated to the term.
- The color-group manager supports multiple sources per group, custom hex
  colors, rename, remove, drag/move, and group reorder. Groups are evaluated
  top to bottom; the first matching group wins. This precedence is deliberate.
- Pathway filters cover GSEA/ORA, GO/KEGG/MSigDB, and direction. Every pathway
  row exposes highlight and exclude actions and mapped/total contributor count.
- SVG and PNG export re-render WebGL traces through Plotly's vector scatter
  renderer. Keep this conversion: direct `scattergl` SVG export rasterizes the
  point layer. Exported figures include current exclusions, colors, labels,
  zoom, guides, and axes.

## Presentation boundary

Keep the UI compact and analysis-first: white/cool-slate surfaces, thin borders,
restrained semantic colors, compact segmented controls, one dominant plot, and
a narrower enrichment panel. Do not add gradients, ornamental cards, or a
competing visual hierarchy. Preserve the responsive collapse defined in the
CSS rather than introducing project-specific inline styles.

## Cache and completion checks

The browser signature includes all result files, annotations/groups, pathway
manifest/results, adapter, renderer, JS/CSS, pathway state, and color palette.
The output is reused only when the signature matches and the HTML contains the
configured version marker.

Before completion:

1. Parse both R files and syntax-check the JavaScript.
2. Validate every input schema and unique transcript ID before payload build.
3. Render at least one representative contrast.
4. Confirm nonzero HTML size, version marker, no external staging directory,
   and one correct manifest row.
5. Open the HTML and exercise view/region switches, pathway filters,
   highlight/exclude precedence, label click/drag/zoom, and SVG/PNG export.
