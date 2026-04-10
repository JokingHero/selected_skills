---
name: ORFik
description: Use this skill when working with Bioconductor ORFik package, it will give you insights into how it operates and many functions it contains.
---

# ORFik: Open Reading Frames in Genomics

ORFik is an R/Bioconductor package for comprehensive analysis of transcriptomics data, specializing in Ribo-seq, RNA-seq, CAGE, and TCP-seq. It provides tools for ORF detection, feature computation, NGS alignment pipelines, and experiment management.

## When to Use This Skill

- Analyzing Ribo-seq/RNA-seq/CAGE data
- Finding and characterizing Open Reading Frames (ORFs)
- Computing translational features (FLOSS, entropy, ORFscore, etc.)
- Managing multi-library NGS experiments
- P-site shifting of ribosomal footprints
- Reassigning TSS using CAGE data
- Differential expression analysis
- NGS alignment pipeline setup

## Quick Reference

| Task | Function | Topic |
|------|----------|-------|
| Find ORFs | `findORFs()`, `findMapORFs()`, `findUORFs()` | [core/orf_detection.md](topics/core/orf_detection.md) |
| Create experiment | `create.experiment()`, `read.experiment()` | [experiment/overview.md](topics/experiment/overview.md) |
| P-shift footprints | `detectRibosomeShifts()`, `shiftFootprintsByExperiment()` | [riboseq/pshifting.md](topics/riboseq/pshifting.md) |
| Compute features | `computeFeatures()`, `fpkm()`, `entropy()` | [features/overview.md](topics/features/overview.md) |
| Load annotation | `loadTxdb()`, `loadRegion()` | [annotation/txdb.md](topics/annotation/txdb.md) |
| Coverage analysis | `coveragePerTiling()`, `covRle()` | [coverage/overview.md](topics/coverage/overview.md) |
| Download SRA data | `download.SRA()`, `download.SRA.metadata()` | [sra/download.md](topics/sra/download.md) |
| STAR alignment | `STAR.align.folder()`, `STAR.index()` | [alignment/star.md](topics/alignment/star.md) |
| Detect Ribo-ORFs | `detect_ribo_orfs()`, `riboORFs()` | [core/orf_classification.md](topics/core/orf_classification.md) |
| QC pipeline | `ORFikQC()`, `QCstats()` | [qc/overview.md](topics/qc/overview.md) |
| Differential expression | `DEG.analysis()`, `DTEG.analysis()` | [difexp/overview.md](topics/difexp/overview.md) |

## Topic Index

### Concepts
- [concepts/data_model.md](topics/concepts/data_model.md) - Experiment, TxDb, Regions, and Features

### Workflows
- [workflows/riboseq_pipeline.md](workflows/riboseq_pipeline.md) - FASTQ to features end-to-end
- [workflows/uorf_analysis.md](workflows/uorf_analysis.md) - Finding and characterizing uORFs
- [workflows/differential_te.md](workflows/differential_te.md) - Comparing translation efficiency
- [workflows/experiment_setup.md](workflows/experiment_setup.md) - Creating and managing experiments
- [workflows/codon_usage.md](workflows/codon_usage.md) - Calculating and plotting codon usage
- [workflows/cage_tss_reassignment.md](workflows/cage_tss_reassignment.md) - Reassigning TSS using CAGE-seq
- [workflows/coverage_and_visualization.md](workflows/coverage_and_visualization.md) - Extracting coverage and heatmaps
- [workflows/sra_download.md](workflows/sra_download.md) - Fetching SRA data and metadata

### Core Functionality
- [core/orf_detection.md](topics/core/orf_detection.md) - ORF finding functions
- [core/orf_classification.md](topics/core/orf_classification.md) - uORFs, alternative ORFs, Ribo-ORFs
- [core/start_stop_codons.md](topics/core/start_stop_codons.md) - Start/stop codon definitions and genetic code tables

### Experiment Management
- [experiment/overview.md](topics/experiment/overview.md) - ORFik experiment class
- [experiment/creation.md](topics/experiment/creation.md) - Creating experiments
- [experiment/api.md](topics/experiment/api.md) - Experiment methods and accessors
- [experiment/filepaths.md](topics/experiment/filepaths.md) - File path management and format conversion

### Ribo-seq Processing
- [riboseq/pshifting.md](topics/riboseq/pshifting.md) - P-site detection and shifting
- [riboseq/periodicity.md](topics/riboseq/periodicity.md) - Periodicity analysis
- [riboseq/features.md](topics/riboseq/features.md) - Ribo-seq specific features

### Annotation
- [annotation/txdb.md](topics/annotation/txdb.md) - Transcript database handling
- [annotation/regions.md](topics/annotation/regions.md) - Loading transcript regions
- [annotation/cage_tss.md](topics/annotation/cage_tss.md) - CAGE-based TSS reassignment
- [annotation/genome_download.md](topics/annotation/genome_download.md) - Genome/annotation download

### Coverage Analysis
- [coverage/overview.md](topics/coverage/overview.md) - Coverage computation and meta-coverage
- [coverage/covrle.md](topics/coverage/covrle.md) - covRle/covRleList classes
- [coverage/heatmaps.md](topics/coverage/heatmaps.md) - Coverage heatmaps

### Feature Computation
- [features/overview.md](topics/features/overview.md) - Feature computation overview
- [features/riboseq_features.md](topics/features/riboseq_features.md) - FLOSS, entropy, TE, disengagement
- [features/sequence_features.md](topics/features/sequence_features.md) - Kozak, GC content, codon usage

### I/O Operations
- [io/overview.md](topics/io/overview.md) - Reading and writing NGS files
- [io/formats.md](topics/io/formats.md) - File formats (ofst, bedo, bedoc) and conversion

### GenomicRanges Helpers
- [helpers/granges.md](topics/helpers/granges.md) - GRanges utilities
- [helpers/grangeslist.md](topics/helpers/grangeslist.md) - GRangesList utilities and grouping
- [helpers/ranges.md](topics/helpers/ranges.md) - Range operations and overlaps

### SRA/Data Download
- [sra/download.md](topics/sra/download.md) - Downloading from SRA, metadata, and EBI

### Alignment Pipeline
- [alignment/star.md](topics/alignment/star.md) - STAR alignment, indexing, and multiQC

### Quality Control
- [qc/overview.md](topics/qc/overview.md) - ORFikQC pipeline, reports, and plots

### Differential Expression
- [difexp/overview.md](topics/difexp/overview.md) - DEG/DTEG analysis, GO enrichment, TE analysis

### Visualization
- [visualization/plots.md](topics/visualization/plots.md) - Coverage plots, heatmaps, PCA, experiment plots

### Utilities
- [utilities/overview.md](topics/utilities/overview.md) - Configuration, filtering, collapsing, and format helpers

## Key Source Files

| Category | Files |
|----------|-------|
| ORF Detection | `R/find_ORFs.R`, `R/ORFs_helpers.R`, `R/uORF_helpers.R` |
| ORF Classification | `R/RiboORFs_detect_and_classify.R`, `R/ORFs_annotations.R` |
| Experiment | `R/experiment_class.R`, `R/experiment.R`, `R/experiment_IO.R` |
| Ribo-seq | `R/shift_footprints.R`, `R/riboseq_features.R` |
| Features | `R/compute_Features.R`, `R/sequence_features.R`, `R/codon_usage.R` |
| Annotation | `R/txdbHelpers.R`, `R/cage_annotations.R`, `R/genome_download.R` |
| Coverage | `R/covRLE_class.R`, `R/coverage_helpers.R`, `R/coverage_heatmaps.R` |
| SRA | `R/SRA_helper.R`, `R/SRA_metadata.R` |
| Alignment | `R/STAR.R`, `R/STAR_multiQC.R` |
| I/O | `R/utils_imports.R`, `R/utils_exports.R`, `R/utils_format_conversion.R` |
| QC/Reports | `R/report.R`, `R/report_helpers.R`, `R/report_plots.R` |
| Differential Expr. | `R/Dif_expression_Analysis.R`, `R/Dif_expression_plots.R`, `R/GO_analysis.R` |
| Helpers | `R/grl_helpers.R`, `R/gr_helpers.R`, `R/ranges_helpers.R`, `R/feature_helpers.R` |
| Utilities | `R/utils.R`, `R/utils_collapse.R`, `R/utils_directory_config.R` |
