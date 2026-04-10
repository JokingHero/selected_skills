# CAGE-based TSS Reassignment Workflow

Accurate 5' UTRs are crucial for finding uORFs and analyzing translation initiation. Standard annotations often lack accurate Transcription Start Sites (TSS) for specific tissues or conditions. You can use CAGE-seq data to reassign the TSS.

## 1. Reassigning TSS on a GRangesList

If you already have your 5' UTRs (leaders) loaded as a `GRangesList`, you can use `reassignTSSbyCage()`:

```R
# Load regions
txdb <- loadTxdb(txdb_path)
fiveUTRs <- loadRegion(txdb, "leaders")

# Load CAGE data (as a GRanges object)
cage_data <- import("path/to/cage.bed")

# Reassign TSS
reassigned_leaders <- reassignTSSbyCage(
  fiveUTRs = fiveUTRs, 
  cage = cage_data, 
  extension = 1000,        # Maximum distance to search upstream
  filterValue = 1          # Minimum CAGE read count
)
```

## 2. Reassigning a Full TxDb

Alternatively, you can update the entire TxDb object directly from the TxDb file path and CAGE file path using `reassignTxDbByCage()`:

```R
# Path to your existing TxDb or GTF database
txdb_path <- "path/to/annotation.sqlite"
cage_path <- "path/to/cage.bed.bgz"

# Reassign and return a new TxDb object
updated_txdb <- reassignTxDbByCage(
  txdb = txdb_path, 
  cage = cage_path,
  extension = 1000
)
```
This is especially useful if you are building a custom pipeline and want to save the new annotation for future downstream use.