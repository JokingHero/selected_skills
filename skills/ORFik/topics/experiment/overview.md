# Experiment Overview

ORFik experiment class for managing NGS libraries.

## Source Files
- `R/experiment_class.R` - Class definition and methods
- `R/experiment.R` - Experiment utilities
- `R/experiment_IO.R` - Reading/writing experiments

## Class Definition

```r
experiment <- setClass("experiment",
  slots = list(
    experiment = "character",  # Experiment name
    txdb = "character",        # Path to txdb/gtf
    fafile = "character",      # Path to fasta genome
    organism = "character",    # Organism name
    assembly = "character",    # Genome assembly
    author = "character",      # Author info
    expInVarName = "logical",  # Include name in R vars
    uniqueMappers = "logical", # Use unique mappers only
    envir = "environment",     # Environment for loaded libs
    resultFolder = "character" # Output folder
  ),
  contains = "DFrame"  # Data frame with library info
)
```

## Required Columns

| Column | Description |
|--------|-------------|
| `filepath` | Path to library file |
| `libtype` | Library type (RFP, RNA, CAGE, etc.) |
| `stage` | Developmental stage/condition |
| `rep` | Replicate number |
| `condition` | Treatment condition |
| `fraction` | Fractionation info |

## Hidden Columns

The `show` method removes several columns from display output:
- `filepath` - always hidden (paths are long)
- `index` - integer row index, added internally
- `reverse` - paired-end / reverse strand info, hidden if present
- `Run` - SRA run IDs, hidden if present

Additionally, any column where all values are identical is hidden from display.

## Key Methods

### Accessors
```r
name(df)              # Experiment name
organism(df)          # Organism name
filepath(df, type)    # Get file paths
libFolder(df)         # Library folder path
refFolder(df)         # Reference folder path
QCfolder(df)          # QC folder path
resFolder(df)         # Results folder
libraryTypes(df)      # Unique library types
runIDs(df)            # SRA run IDs
uniqueMappers(df)     # Unique mapper status
envExp(df)            # Environment pointer
symbols(df)           # Gene symbols table
```

### Design Methods
```r
design(df)                      # Design column names
design(df, as.formula = TRUE)   # As formula
model.matrix(df)                # Design matrix
```

### Validation
```r
validateExperiments(df)  # Check validity
```

## Example

```r
# Load template experiment (Human toy-data)
df <- ORFik.template.experiment()
df
# ORFik experiment: ORFik (Tjeldnes et al.)
# Libraries: 4 library types and 16 runs
# Organism: Homo sapiens

# Access slots
organism(df)        # "Homo sapiens"
libraryTypes(df)    # "CAGE" "PAS" "RFP" "RNA"
filepath(df, "default")
```

## Related Topics
- [creation.md](creation.md) - Creating experiments
- [api.md](api.md) - Full API reference
- [filepaths.md](filepaths.md) - File path management
