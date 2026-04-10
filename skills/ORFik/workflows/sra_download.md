# SRA Data Download Workflow

ORFik provides wrapper functions around the SRA Toolkit to simplify downloading public sequencing data and metadata.

## 1. Fetching Metadata

Always download the metadata first. This allows you to inspect the experiment structure, sequencing platform, and library types before downloading massive FASTQ files.

```R
# Search by SRP (Study), GSE (GEO), or PRJNA (BioProject) accession
srp_accession <- "SRP012047"
outdir <- "data/fastq"

info <- download.SRA.metadata(
  SRP = srp_accession, 
  outdir = outdir
)
```
The resulting `info` object is a data frame containing the Run IDs, library layouts, and other experimental details.

## 2. Downloading FASTQ Files

Once you have the metadata, pass it directly to `download.SRA()`. By default, it will attempt to download from the EBI FTP (which is often faster and avoids SRA-toolkit configuration issues) or fallback to `fastq-dump`/`fasterq-dump`.

```R
# Download the data based on the metadata
download.SRA(
  info = info, 
  outdir = outdir, 
  rename = TRUE     # Renames files based on metadata instead of raw SRR IDs
)
```

**Note:** If you only want to test a pipeline, you can use the `subset` argument to download a fixed number of reads per library:
```R
# Download only the first 50,000 reads for testing
download.SRA(info, outdir, subset = 50000)
```