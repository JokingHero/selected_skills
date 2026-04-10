# Transcript Database Handling

Loading and managing TxDb objects.

## Source Files
- `R/txdbHelpers.R` - Main txdb functions
- `R/experiment_class.R` - `canonical_isoforms()`

## Loading

### loadTxdb()
Universal TxDb loader.

```r
loadTxdb(txdb, chrStyle = NULL, organism = NA, chrominfo = NULL)
```

**Input types:**
- `.db`/`.sqlite` path: Load directly
- `.gtf`/`.gff` path: Convert to TxDb
- TxDb object: Return as-is
- experiment: Use `df@txdb`

**Example:**
```r
txdb <- loadTxdb("annotation.gtf")
txdb <- loadTxdb("annotation.db")  # Faster, pre-converted
txdb <- loadTxdb(df)  # From experiment
```

### makeTxdbFromGenome()
Create optimized TxDb from GTF + FASTA.

```r
makeTxdbFromGenome(gtf, genome = NULL, organism,
                   optimize = FALSE, gene_symbols = FALSE,
                   uniprot_id = FALSE, pseudo_5UTRS_if_needed = NULL,
                   minimum_5UTR_percentage = 30,
                   return = is.null(txdb_file_out_path),
                   txdb_file_out_path = paste0(gtf, ".db"),
                   symbols_file_out_path = file.path(dirname(gtf), "gene_symbol_tx_table.fst"))
```

**Arguments:**
- `optimize`: Create fast-load RDS versions
- `gene_symbols`: Download and store gene symbols
- `pseudo_5UTRS_if_needed`: Add pseudo 5' UTRs if coverage below threshold
- `minimum_5UTR_percentage`: Threshold for `pseudo_5UTRS_if_needed` (default 30%)
- `return`: Return TxDb object? Default is `TRUE` when `txdb_file_out_path` is `NULL`
- `symbols_file_out_path`: Where to save gene symbol table

**Creates:**
- `annotation.db`: SQLite TxDb
- Optimized RDS files (if `optimize = TRUE`)
- `gene_symbol_tx_table.fst` (if `gene_symbols = TRUE`)

## Regions

### loadRegion()
Load transcript regions.

```r
loadRegion(txdb, part = "tx", names.keep = NULL,
           by = "tx", skip.optimized = FALSE)
```

**Parts:**
| Part | Description |
|------|-------------|
| `tx` | All transcripts |
| `mrna` | Transcripts with CDS |
| `ncRNA` | Non-coding transcripts |
| `leader` | 5' UTRs |
| `cds` | Coding sequences |
| `trailer` | 3' UTRs |
| `intron` | Introns |
| `uorfs` | Upstream ORFs |

Many aliases are accepted (e.g. `"leaders"`, `"5utr"`, `"fiveUTRs"` all map to leaders). See `regionAliasMap()` for the full list.

**Example:**
```r
cds <- loadRegion(txdb, "cds")
leaders <- loadRegion(txdb, "leader", names.keep = top_tx)
```

### loadRegions()
Load multiple regions at once. Assigns regions to environment via `assign()`.

```r
loadRegions(txdb, parts = c("mrna", "leaders", "cds", "trailers"),
            extension = "", names.keep = NULL,
            by = "tx", skip.optimized = FALSE,
            envir = .GlobalEnv)
```

**Returns:** `invisible(NULL)`. Regions are assigned into `envir` (default `.GlobalEnv`).

```r
loadRegions(txdb, c("leaders", "cds", "trailers"))
# leaders, cds, trailers now exist in .GlobalEnv
```

## Transcript Selection

### filterTranscripts()
Filter transcripts by minimum lengths.

```r
filterTranscripts(txdb, minFiveUTR = 30L, minCDS = 150L,
                  minThreeUTR = 30L, longestPerGene = TRUE,
                  stopOnEmpty = TRUE, by = "tx",
                  create.fst.version = FALSE)
```

**Returns:** Character vector of transcript names.

### canonical_isoforms()
Get canonical transcript isoforms. Source: `R/experiment_class.R`.

```r
canonical_isoforms(x)  # For experiment
```

## Helpers

### getGtfPathFromTxdb() *(internal)*
Extract original GTF path from TxDb.

### optimizedTranscriptLengths()
Get pre-computed transcript lengths.

## Related Topics
- [regions.md](regions.md) - Region loading
- [cage_tss.md](cage_tss.md) - TSS reassignment
