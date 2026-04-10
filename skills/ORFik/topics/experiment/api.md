# Experiment API

Methods and accessors for ORFik experiments.

## Source Files
- `R/experiment_class.R` - Method definitions
- `R/experiment.R` - Utilities

## Accessor Methods

### Basic Accessors
```r
name(df)              # Experiment name
organism(df)          # Organism (from slot or txdb)
seqlevels(df)         # From fasta index
seqinfo(df)           # From fasta
seqnames(df)          # From fasta
envExp(df)            # Environment pointer
uniqueMappers(df)     # Unique mappers flag
runIDs(df)            # SRR/ERR/DRR IDs
```

### Folder Accessors
```r
libFolder(df)         # Library file directory
refFolder(df)         # Reference file directory
resFolder(df)         # Results output directory
QCfolder(df)          # QC stats folder
```

### Data Accessors
```r
symbols(df)           # Gene symbols table
design(df)            # Experimental design columns
model.matrix(df)      # Design model matrix
canonical_isoforms(df) # Canonical transcript isoforms
```

## Library Loading

### outputLibs()
Load libraries into R environment.

```r
outputLibs(df, type = "default",
           paths = filepath(df, type, only_unique_mappers = only_unique_mappers),
           param = NULL, strandMode = 0,
           naming = "minimum",
           library.names = name_decider(df, naming),
           output.mode = "envir",
           chrStyle = NULL,
           envir = envExp(df),
           # ... additional params, see ?outputLibs
           )
```

**Arguments:**
- `type`: File type ("default", "ofst", "pshifted", "cov", "covl", "bed", etc.)
- `output.mode`: `"envir"` (assign to environment), `"list"` (return as list), `"envirlist"` (both)
- `envir`: Where to load, default `envExp(df)` (which defaults to `.GlobalEnv`)
- `naming`: `"minimum"` (unique-minimal names), `"full"`, or `"fullexp"` (with experiment prefix)
- `force`: logical, default TRUE. Reload even if already loaded.
- `only_unique_mappers`: logical, default `uniqueMappers(df)`

**Returns:** NULL (assigns to environment), or list if output.mode is "list"/"envirlist"

### bamVarName()
Get variable names for libraries.

```r
bamVarName(df,
           skip.replicate = length(unique(df$rep)) == 1,
           skip.condition = length(unique(df$condition)) == 1,
           skip.stage = length(unique(df$stage)) == 1,
           skip.fraction = length(unique(df$fraction)) == 1,
           skip.experiment = !tryCatch(df@expInVarName, error = function(e) FALSE),
           skip.libtype = FALSE,
           fraction_prepend_f = TRUE)
```

Each `skip.*` parameter defaults to TRUE when that column has only 1 unique
value (i.e., it is skipped when it does not differentiate samples).
`skip.experiment` defaults to TRUE when `expInVarName` slot is FALSE.

## Library Type Detection

```r
libraryTypes(df, uniqueTypes = TRUE)
```

Returns unique library types (e.g., "CAGE", "PAS", "RFP", "RNA").

## Design Methods

### design()
Get experimental design columns.

```r
design(df, batch.correction.design = FALSE,
       as.formula = FALSE, multi.factor = TRUE)
```

Returns columns that separate samples (e.g., c("libtype", "stage")).

### model.matrix()
Create design matrix for DE analysis.

```r
model.matrix(df, design_formula = design(df, as.formula = TRUE))
```

## Subsetting

Experiments can be subset like data.frames:

```r
# RFP libraries only
df[df$libtype == "RFP", ]

# Specific stage
df[df$stage == "embryo", ]
```

## Library Management

### mergeLibs()
Merge libraries by aggregating read counts. Only for .ofst files.

```r
mergeLibs(df,
          out_dir = file.path(libFolder(df), "ofst_merged"),
          mode = "all",
          type = "ofst",
          keep_all_scores = TRUE,
          # ... additional params, see ?mergeLibs
          )
```

**Modes:** `"all"` (merge everything), `"rep"` (collapse replicates), `"lib"` (collapse per library type)

### remove.experiments()
Remove loaded experiment libraries from R environment.

```r
remove.experiments(df, envir = envExp(df))
```

## Related Topics
- [overview.md](overview.md) - Experiment class
- [filepaths.md](filepaths.md) - File path management
