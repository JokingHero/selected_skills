# Sequence Features

Features computed from DNA/RNA sequences.

## Source Files
- `R/sequence_features.R` - Sequence-based features
- `R/codon_usage.R` - Codon usage analysis
- `R/general_plots.R` - kozakHeatmap, kozak_IR_ranking

## Kozak Sequence Score
Strength of translation initiation context using position weight matrix.

```r
kozakSequenceScore(grl, tx, faFile, species = "human",
                   include.N = FALSE)
```
**Arguments:**
- `grl`: ORFs (GRangesList)
- `tx`: Transcripts
- `faFile`: FaFile or BSgenome
- `species`: `"human"`, `"mouse"`, `"zebrafish"`, or a custom pfm matrix
- `include.N`: Allow N bases to count in scoring

**Returns:** Numeric score (higher = stronger Kozak context)

### kozakHeatmap()
Visualize Kozak context from pre-computed sequences and rates.

```r
kozakHeatmap(seqs, rate, start = 1,
             stop = max(nchar(seqs)),
             skip.startCodon = FALSE,
             xlab = "TIS", type = "ribo-seq")
             # ... additional params, see ?kozakHeatmap
```
**Arguments:**
- `seqs`: Character vector of sequences around TIS
- `rate`: Numeric vector, a scoring rate per sequence (e.g., FPKM)

### kozak_IR_ranking()
Rank by initiation context and initiation rate.

```r
kozak_IR_ranking(cds_k, mrna, dt.ir, faFile,
                 group.min = 10, species = "human")
```

## GC Content
Guanine-cytosine percentage.

```r
gcContent(seqs, fa = NULL)
```
**Arguments:**
- `seqs`: Character/DNAStringSet, or GRangesList (requires `fa`)
- `fa`: FaFile or BSgenome (required only when `seqs` is GRangesList)

**Returns:** Numeric vector of GC fractions (0-1)

## Codon Usage

### codon_usage()
Compute per-codon ribosome occupancy from reads.

```r
codon_usage(reads, cds, mrna, faFile, filter_table,
            filter_cds_mod3 = TRUE,
            with_A_sites = TRUE,
            aligned_position = "center",
            code = GENETIC_CODE)
            # ... additional params, see ?codon_usage
```
**Arguments:**
- `reads`: Ribo-seq reads (GRanges/GAlignments)
- `cds`: CDS regions (GRangesList)
- `mrna`: mRNA transcripts (GRangesList)
- `faFile`: FaFile or BSgenome
- `filter_table`: A count table for filtering (from `countTable()`)

**Returns:** data.table with codon-level occupancy

### codon_usage_exp()
Codon usage from an ORFik experiment.

```r
codon_usage_exp(df, reads, cds = loadRegion(txdb, "cds"),
                mrna = loadRegion(txdb, "mrna"),
                filter_cds_mod3 = TRUE,
                faFile = df@fafile,
                with_A_sites = TRUE,
                code = GENETIC_CODE,
                aligned_position = "center")
                # ... additional params, see ?codon_usage_exp
```

### codon_usage_plot()
Plot codon usage heatmap.

```r
codon_usage_plot(res,
                 score_column = res$relative_to_max_score,
                 ylab = "Ribo-seq library",
                 legend.position = "none")
                 # ... additional params, see ?codon_usage_plot
```
**Arguments:**
- `res`: Result from `codon_usage()` or `codon_usage_exp()`

### diff_exp_codon()
Differential codon usage between conditions.

```r
diff_exp_codon(dt, min_ratio_change = 1.7,
               min_total_N_codons = 100,
               exclude_start_stop = FALSE,
               codon_score = "percentage",
               background = NULL)
```
**Arguments:**
- `dt`: data.table from `codon_usage()` / `codon_usage_exp()`

## Codon Dot Plots

### codon_dotplot()
Visualize codon preferences.

```r
codon_dotplot(dt, codon_score = "percentage",
              min_total_N_codons = 100,
              add_plotly_tooltip = TRUE)
```
**Arguments:**
- `dt`: data.table from `diff_exp_codon()`

## Related Topics
- [overview.md](overview.md) - computeFeatures()
- [riboseq_features.md](riboseq_features.md) - Ribo-seq features
