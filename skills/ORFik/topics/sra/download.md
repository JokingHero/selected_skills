# SRA Data Download

Download sequencing data from NCBI SRA.

## Source Files
- `R/SRA_helper.R` - Main download functions (475 lines)
- `R/SRA_metadata.R` - Metadata extraction
- `R/SRA_Entrez_API.R` - API access

## Main Functions

### download.SRA()
Download FASTQ files from SRA.

```r
download.SRA(info, outdir, rename = TRUE,
             fastq.dump.path = install.sratoolkit(),
             settings = "--skip-technical --split-files",
             subset = NULL, compress = TRUE,
             use.ebi.ftp = is.null(subset),
             ebiDLMethod = "auto", timeout = 5000,
             BPPARAM = bpparam())
```

**Arguments:**
- `info`: SRR numbers or metadata data.frame with Run/SRR column
- `outdir`: Output directory
- `rename`: Auto-rename from metadata (TRUE), or character vector of names
- `subset`: integer or NULL. Download only first N reads (forces fastq-dump)
- `use.ebi.ftp`: Use faster EBI download (default TRUE when subset is NULL)
- `ebiDLMethod`: Download method for EBI FTP, default "auto"
- `timeout`: Seconds before killing download, default 5000
- `BPPARAM`: Parallelization backend

**Returns:** character vector of downloaded file paths

### download.SRA.metadata()
Get metadata for SRA project.

```r
download.SRA.metadata(SRP, outdir = tempdir(),
                      remove.invalid = TRUE, auto.detect = FALSE,
                      abstract = "printsave", force = FALSE,
                      rich.format = FALSE, fetch_GSE = FALSE)
```

**Arguments:**
- `SRP`: Study ID (SRP, ERP, DRP, PRJ, or GSE)
- `outdir`: Where to save metadata CSV, default tempdir()
- `remove.invalid`: Remove runs with 0 reads
- `auto.detect`: Guess LIBRARYTYPE, REPLICATE, STAGE, CONDITION columns
- `abstract`: "printsave", "print", "save", or "no"
- `force`: Re-download even if file exists
- `rich.format`: Fetch all Experiment and Sample attributes
- `fetch_GSE`: Search for and append GEO column

**Returns:** data.table with run info, 1 row per sample

### browseSRA()
Open SRA in browser for a bioproject.

```r
browseSRA(x, browser = getOption("browser"))
```

**Arguments:**
- `x`: Bioproject ID (character)
- `browser`: Browser to use, default getOption("browser")

### get_bioproject_candidates()
Query NCBI for bioproject IDs matching a search term.

```r
get_bioproject_candidates(term = "Ribosome Profiling human",
                          as_accession = TRUE,
                          add_study_title = FALSE,
                          RetMax = 10000)
```

**Arguments:**
- `term`: Search term, spaces become AND
- `as_accession`: Return PRJNA/PRJEB accessions (TRUE) or numeric IDs (FALSE)
- `add_study_title`: Return data.table with id and title columns
- `RetMax`: Max IDs to return

**Returns:** character vector of accessions/IDs, or data.table if add_study_title is TRUE

### download_gene_info()
Download gene summary from NCBI RefSeq.

```r
download_gene_info(gene = "CCND1", organism = "Homo sapiens",
                   by = "symbol")
```

**Arguments:**
- `gene`: Gene name (symbol) or Ensembl ID
- `organism`: Scientific name, default "Homo sapiens"
- `by`: "symbol" or "ensembl_id"

**Returns:** character, summary text for gene

### download_gene_homologues()
Download orthologues from Ensembl REST API.

```r
download_gene_homologues(gene_id = "ENSG00000110092",
                         organism = "Homo sapiens")
```

**Returns:** data.table with species and gene_id columns

## Installation

### install.sratoolkit()
Install SRA toolkit.

```r
install.sratoolkit(folder = "~/bin", version = "2.11.3")
```

## EBI Download (Faster)

### download.ebi() *(internal)*
Download from EBI FTP. Called automatically by download.SRA when use.ebi.ftp is TRUE.

```r
download.ebi(info, outdir, rename = TRUE,
             ebiDLMethod = "auto", timeout = 5000,
             BPPARAM = bpparam())
```

### find_url_ebi()
Locate fastq files on EBI FTP servers.

```r
find_url_ebi(SRR, stop.on.error = FALSE, study = NULL,
             ebi_file_format = "fastq_ftp",
             convert_to_ascp = FALSE)
```

**Arguments:**
- `SRR`: SRR/ERR/DRR numbers
- `stop.on.error`: Stop if files not found (default FALSE)
- `study`: Optional PRJ study ID to speed up search
- `ebi_file_format`: "fastq_ftp" or "sra_ftp"
- `convert_to_ascp`: Use ASCP server instead of FTP

**Returns:** character vector of full URLs (2 per paired-end sample)

## Workflow

```r
# 1. Get metadata
info <- download.SRA.metadata("SRP226389", outdir)

# 2. Download files
files <- download.SRA(info, outdir)

# 3. Or download subset for testing
files <- download.SRA(info, outdir, subset = 1000)
```

## Related Topics
- [metadata.md](metadata.md) - SRA metadata
- [../alignment/star.md](../alignment/star.md) - STAR alignment
