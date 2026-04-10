# Differential Expression

Differential expression analysis.

## Source Files
- `R/Dif_expression_Analysis.R` - Main DE functions
- `R/Dif_expression_helpers.R` - Helpers (379 lines)
- `R/Dif_expression_plots.R` - Plots (405 lines)
- `R/GO_analysis.R` - Gene ontology

## Main Functions

### DEG.analysis()
Run DESeq2 differential expression analysis on one experiment (e.g. RNA-seq).

```r
DEG.analysis(df, target.contrast = design[1],
             design = ORFik::design(df), p.value = 0.05,
             counts = countTable(df, "mrna", type = "summarized"),
             batch.effect = TRUE,
             # ... additional params, see ?DEG.analysis
             lfcShrinkType = "normal")
```

**Arguments:**
- `df`: ORFik experiment (usually RNA-seq)
- `target.contrast`: Column name for comparison (default: first design factor)
- `design`: Character vector of design factors
- `p.value`: Adjusted p-value threshold (default 0.05)
- `counts`: SummarizedExperiment of counts
- `batch.effect`: Include replicate in design (default TRUE)
- `pairs`: List of contrast pairs, default combn.pairs(...)
- `as.data.table`: Return data.table (TRUE) or list of DESeq results (FALSE)
- `fitType`: DESeq2 fitType
- `lfcShrinkType`: Shrinkage type, default "normal"

**Returns:** data.table with columns: contrast, id, Regulation, LFC, padj, meanCounts

### DEG_model()
Create DESeq2 model without running results.

```r
DEG_model(df, target.contrast = design[1],
          design = ORFik::design(df), p.value = 0.05,
          counts = countTable(df, "mrna", type = "summarized"),
          batch.effect = TRUE,
          fitType = c("parametric", "local", "mean", "glmGamPoi"))
```

**Returns:** a DESeqDataSet object

### DEG_model_results()
Extract results from a DESeqDataSet.

```r
DEG_model_results(ddsMat_rna, target.contrast, pairs,
                  p.value = 0.05, lfcShrinkType = "normal",
                  as.data.table = TRUE)
```

**Arguments:**
- `ddsMat_rna`: DESeqDataSet from DEG_model()
- `target.contrast`: Contrast column name
- `pairs`: List of contrast pairs
- `p.value`: Adjusted p-value threshold (default 0.05)
- `lfcShrinkType`: Shrinkage type, default "normal"

### DTEG.analysis()
Differential translational efficiency analysis (deltaTE). Requires TWO experiments.

```r
DTEG.analysis(df.rfp, df.rna,
              output.dir = QCfolder(df.rfp),
              target.contrast = design[1],
              design = ORFik::design(df.rfp), p.value = 0.05,
              RFP_counts = countTable(df.rfp, "cds", type = "summarized"),
              RNA_counts = countTable(df.rna, "mrna", type = "summarized"),
              batch.effect = FALSE,
              # ... additional params, see ?DTEG.analysis
              complex.categories = FALSE)
```

**Arguments:**
- `df.rfp`: ORFik experiment of Ribo-seq (numerator)
- `df.rna`: ORFik experiment of RNA-seq (denominator)
- `output.dir`: Directory to save plots, default QCfolder(df.rfp)
- `target.contrast`: Column for comparison
- `RFP_counts`: SummarizedExperiment for Ribo-seq CDS counts
- `RNA_counts`: SummarizedExperiment for RNA-seq mRNA counts
- `complex.categories`: Separate into detailed regulation groups (default FALSE)

**Returns:** data.table with columns: contrast, Regulation, id, rna.lfc, rfp.lfc, te.lfc, rna.padj, rfp.padj, te.padj, rna.meanCounts, rfp.meanCounts

**Regulation categories:**
- No change, Translation, Buffering, mRNA abundance
- Complex mode adds: Expression, Forwarded, Inverse

### te.table()
Create TE table with log2 fpkm values.

```r
te.table(df.rfp, df.rna,
         filter.rfp = 1, filter.rna = 1,
         collapse = FALSE)
```

**Returns:** data.table with columns: variable, rfp_log2, rna_log2, rna_log10, TE_log2, id

### te.plot()
Create TE plots (within-sample and between-sample).

```r
te.plot(df.rfp, df.rna,
        output.dir = QCfolder(df.rfp),
        type = c("default", "between"),
        filter.rfp = 1, filter.rna = 1,
        collapse = FALSE,
        # ... additional params, see ?te.plot
        )
```

## Visualization

### DEG.plot.static()
Static MA-plot for DEG results.

```r
DEG.plot.static(dt, output.dir = NULL,
                p.value.label = 0.05,
                plot.title = "", plot.ext = ".pdf",
                # ... additional params, see ?DEG.plot.static
                xlim = "auto", ylim = "bidir.max")
```

**Arguments:**
- `dt`: data.table from DEG.analysis()
- `output.dir`: Directory to save, or NULL
- `xlim`/`ylim`: "auto", "bidir.max", or numeric vector

### DTEG.plot()
Plot DTEG results (RNA LFC vs RFP LFC).

```r
DTEG.plot(dt, output.dir = NULL,
          p.value.label = ifelse(!is.null(attr(dt, "p.value")),
                                 attr(dt, "p.value"), 0.05),
          plot.title = "", plot.ext = ".pdf",
          # ... additional params, see ?DTEG.plot
          plot_to_console = TRUE)
```

**Arguments:**
- `dt`: data.table from DTEG.analysis()
- `output.dir`: Directory to save, or NULL
- `xlim`/`ylim`: "auto", "bidir.max", or numeric vector

## GO Analysis

### go_analaysis_gorilla()
GO enrichment using GOrilla web service.

```r
go_analaysis_gorilla(target_genes, background_genes,
                     organism,
                     analysis_name = paste0("Go_analysis_", organism),
                     open_browser = TRUE,
                     pvalue_thresh = 10e-3,
                     db = "all")
```

**Arguments:**
- `target_genes`: Character vector of gene symbols or path to txt file
- `background_genes`: Character vector of background gene symbols or path
- `organism`: Scientific name, e.g. "Homo sapiens"
- `db`: "all", "proc", "func", or "comp"

**Returns:** URL to GOrilla results

### DEG_gorilla()
Run GOrilla GO analysis per contrast and regulation group from DEG/DTEG results.

```r
DEG_gorilla(dt, output_dir, organism)
```

**Arguments:**
- `dt`: data.table from DEG/DTEG analysis with external_gene_name column
- `output_dir`: Path to save results
- `organism`: Scientific name

### DEG_gorilla_plot()
Plot GOrilla enrichment results.

```r
DEG_gorilla_plot(dt, top_n = 20L, enrich_cutoff = 8)
```

**Arguments:**
- `dt`: data.table from DEG_gorilla_local_load_data()
- `top_n`: Max GO terms per facet (default 20)
- `enrich_cutoff`: Minimum enrichment ratio (default 8)

## Workflow

```r
# 1. DEG analysis (RNA-seq only)
df.rna <- df[df$libtype == "RNA",]
dt <- DEG.analysis(df.rna)

# 2. DTEG analysis (Ribo-seq + RNA-seq)
df.rfp <- df[df$libtype == "RFP",]
df.rna <- df[df$libtype == "RNA",]
dt <- DTEG.analysis(df.rfp, df.rna)

# 3. Plot results
DTEG.plot(dt)

# 4. GO enrichment (requires gene symbols)
dt_sym <- append_gene_symbols(dt, symbols(df))
DEG_gorilla(dt_sym, output_dir, "Homo sapiens")
```

## Related Topics
- [go_analysis.md](go_analysis.md) - GO enrichment
- [../experiment/overview.md](../experiment/overview.md) - Experiments
