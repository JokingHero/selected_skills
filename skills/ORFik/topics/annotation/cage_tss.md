# CAGE-based TSS Reassignment

Reassign transcript start sites using CAGE data.

## Source Files
- `R/cage_annotations.R` - Main CAGE functions
- `R/txdbHelpers.R` - Txdb updates

## Main Functions

### reassignTSSbyCage()
Reassign 5' UTR start sites.

```r
reassignTSSbyCage(fiveUTRs, cage, extension = 1000,
                  filterValue = 1, restrictUpstreamToTx = FALSE,
                  removeUnused = FALSE, preCleanup = TRUE,
                  cageMcol = FALSE)
```

### assignTSSByCage()
Add pseudo TSS for transcripts without 5' UTRs.

```r
assignTSSByCage(txdb, cage, extension = 1000,
                filterValue = 1, restrictUpstreamToTx = FALSE,
                removeUnused = FALSE, preCleanup = TRUE,
                pseudoLength = 1)
```

`cage` has no default (required). `pseudoLength` defaults to `1` (not 30). If no CAGE supports a leader, its width is set to `pseudoLength` bases. Set `cage = NULL` to create only pseudo leaders without CAGE reassignment.

### reassignTxDbByCage()
Full txdb update with new TSS.

```r
reassignTxDbByCage(txdb, cage, extension = 1000,
                   filterValue = 1, restrictUpstreamToTx = FALSE,
                   removeUnused = FALSE, preCleanup = TRUE)
```

## CAGE Data Processing

### filterCage()
Filter CAGE peaks by score. *(internal)*

```r
filterCage(cage, filterValue = 1, fiveUTRs = NULL,
           preCleanup = TRUE)
```

### extendsTSSexons()
Extend first exons for CAGE search. *(internal)*

```r
extendsTSSexons(fiveUTRs, extension = 1000)
```

### findNewTSS()
Find new TSS peaks. *(internal)*

```r
findNewTSS(fiveUTRs, cageData, extension, restrictUpstreamToTx)
```

### addNewTSSOnLeaders()
Apply new TSS to leader exons. *(internal)*

```r
addNewTSSOnLeaders(fiveUTRs, maxPeakPosition, removeUnused, cageMcol)
```

## Workflow
```r
# 1. Load 5' UTRs
leaders <- loadRegion(txdb, "leader")

# 2. Reassign with CAGE
cage <- fimport("cage_data.bed")  # CAGE peaks
new_leaders <- reassignTSSbyCage(leaders, cage, filterValue = 10)

# 3. Get sequences
seqs <- txSeqsFromFa(new_leaders, fa)
```

## Parameters
- `filterValue`: Min CAGE peak score (default 1)
- `extension`: Search space upstream (default 1000bp)
- `restrictUpstreamToTx`: Limit to nearest upstream transcript
- `removeUnused`: Remove transcripts without CAGE support
- `preCleanup`: Remove reads near existing TSS (+/- 5 bases) to reduce noise
- `cageMcol`: Add CAGE scores to metadata

## Related Topics
- [txdb.md](txdb.md) - TxDb management
- [genome_download.md](genome_download.md) - Download annotations
