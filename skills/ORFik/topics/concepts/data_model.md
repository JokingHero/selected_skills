# ORFik Conceptual Data Model

Understanding how ORFik represents data is key to using the package efficiently. This concept maps out the relationships between **Experiments**, **Annotations**, **Regions**, and **Features**.

## The Experiment
At the core of ORFik is the `experiment` class. It acts as an orchestrator that knows:
- **Where the files are**: Paths to BAM/BED/WIG files.
- **Library Metadata**: Which files are Ribo-seq (RFP) vs RNA-seq (RNA), replicates, and conditions.
- **Reference Pointers**: File paths to the TxDb/GTF annotation and the genome FASTA.

## Annotations and TxDb
ORFik relies heavily on Bioconductor's `TxDb` (Transcript Database) for fast annotation querying.
- `loadTxdb(df)` reads the reference GTF associated with the experiment `df`.
- The `TxDb` defines the coordinates of transcripts, CDS, exons, and UTRs.

## Regions
Once you have an annotation, you extract specific biological **Regions** as `GRangesList` objects using `loadRegion()`:
```R
cds <- loadRegion(df, "cds")
leaders <- loadRegion(df, "leaders")
```
These represent the genomic coordinates of your regions of interest (e.g., ORFs or UTRs).

## Features
**Features** are mathematical/predictive metrics computed for specific **Regions** using the read coverage from the libraries in an **Experiment**.
- For example, you compute the `FLOSS` or `Entropy` feature over a `GRangesList` of uORFs, using the Ribo-seq footprints loaded from the `experiment` file paths.
- Features are often calculated using `computeFeatures()`, which brings together the Regions (ORFs), the reads (RFP/RNA), and the annotation sequence.