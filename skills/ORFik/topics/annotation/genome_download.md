# Genome and Annotation Download

Automatic download of genome sequences and annotations.

## Source Files
- `R/genome_download.R` - Main download functions
- `R/genome_download_helper.R` - Helper functions
- `R/SRA_metadata.R` - `get_bioproject_candidates()`, `download_gene_info()`, `download_gene_homologues()`
- `R/utils_directory_config.R` - `list.genomes()`

## Main Functions

### getGenomeAndAnnotation()
Download genome and GTF from Ensembl.

```r
getGenomeAndAnnotation(organism, output.dir, db = "ensembl",
                       GTF = TRUE, genome = TRUE,
                       merge_contaminants = TRUE, phix = FALSE,
                       ncRNA = FALSE, tRNA = FALSE, rRNA = FALSE,
                       gunzip = TRUE, remake = FALSE,
                       # ... additional params, see ?getGenomeAndAnnotation
                       assembly_type = c("primary_assembly", "toplevel"),
                       optimize = FALSE, gene_symbols = FALSE,
                       pseudo_5UTRS_if_needed = NULL)
```

**Arguments:**
- `organism`: Scientific name (e.g., "Homo sapiens")
- `output.dir`: Where to save files
- `db`: Database type ("ensembl", "refseq", or "genbank")
- `GTF`: Download annotation
- `genome`: Download genome FASTA
- `merge_contaminants`: Merge contaminant fastas into one file
- `phix`, `ncRNA`, `tRNA`, `rRNA`: Download contaminant sequences
- `gunzip`: Uncompress downloaded files
- `remake`: Re-download everything
- `optimize`: Create fast-load RDS objects
- `gene_symbols`: Download and store gene symbols
- `pseudo_5UTRS_if_needed`: Add pseudo 5' UTRs (integer length or NULL)

**Returns:** Named character vector of file paths

### get_bioproject_candidates()
Query NCBI eutils for BioProject IDs matching a search term. Source: `R/SRA_metadata.R`.

```r
get_bioproject_candidates(term = "Ribosome Profiling human",
                          as_accession = TRUE,
                          add_study_title = FALSE,
                          RetMax = 10000)
```

**Arguments:**
- `term`: Search term (e.g., "Ribosome Profiling Saccharomyces cerevisiae"). Spaces become AND.
- `as_accession`: Return PRJNA/PRJEB accessions (TRUE) or numeric IDs (FALSE)
- `add_study_title`: If TRUE, return data.table with id and title columns
- `RetMax`: Maximum number of IDs to return

**Returns:** Character vector of accessions/IDs, or data.table if `add_study_title = TRUE`.

### get_silva_rRNA()
Download SILVA SSU & LSU rRNA database (version 138.1).

```r
get_silva_rRNA(output.dir)
```

Takes only `output.dir`, no organism parameter.

## File Organization
```
output.dir/
  ├── genome.fasta      # Genome sequence
  ├── annotations.gtf   # Gene annotation
  └── ORFik_optimized/
      └── [region].rds  # Pre-computed regions
```

## Helper Functions

- `list.genomes()`: List locally downloaded ORFik-made genomes in the reference folder. Source: `R/utils_directory_config.R`.
- `find_url_ebi()`: Find EBI FTP URLs for SRA fastq/sra file downloads by SRR/ERR/DRR numbers. Source: `R/SRA_helper.R`.
- `fix_malformed_gff()`: Remove oversized lines from malformed GFF files. Source: `R/genome_download_helper.R`.
- `download_gene_info()`: Download gene summary from NCBI RefSeq. Source: `R/SRA_metadata.R`.
- `download_gene_homologues()`: Download orthologue information from Ensembl REST API. Source: `R/SRA_metadata.R`.

## Related Topics
- [txdb.md](txdb.md) - TxDb creation
- [cage_tss.md](cage_tss.md) - TSS reassignment
