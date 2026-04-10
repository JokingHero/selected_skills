# Creating Experiments

How to create and manage ORFik experiments.

## Source Files
- `R/experiment_IO.R` - `create.experiment()`, `read.experiment()`, `save.experiment()`
- `R/experiment.R` - `ORFik.template.experiment()`, `list.experiments()`

## create.experiment()

Create a data.frame template from a directory of NGS files. NOTE: this returns
a data.frame template, NOT an experiment object. Use `read.experiment()` on the
template or saved csv to get an experiment object.

```r
create.experiment(dir, exper,
                  saveDir = ORFik::config()["exp"],
                  txdb = "", fa = "",
                  organism = "", assembly = "",
                  pairedEndBam = FALSE,
                  viewTemplate = FALSE,
                  types = c("bam", "bed", "wig", "bigWig", "ofst"),
                  libtype = "auto", stage = "auto", rep = "auto",
                  condition = "auto", fraction = "auto",
                  author = "",
                  # ... additional params, see ?create.experiment
                  )
```

**Arguments:**
- `dir`: Directory with NGS files
- `exper`: Short experiment name
- `saveDir`: Where to save .csv, default `ORFik::config()["exp"]`. Set to NULL to not save.
- `txdb`: Path to TxDb or gff/gtf (default `""`)
- `fa`: Path to fasta genome (default `""`)
- `organism`: Scientific name (default `""`)
- `assembly`: Genome assembly name (default `""`)
- `pairedEndBam`: logical or logical vector per library (default `FALSE`)
- `viewTemplate`: Run View() on result (default `FALSE`)
- `types`: File types to include (default `c("bam", "bed", "wig", "bigWig", "ofst")`)
- `libtype`, `stage`, `rep`, `condition`, `fraction`: `"auto"` for auto-detection, or character vector
- `author`: Main author (default `""`)
- `files`: File paths, default auto-detected via `findLibrariesInFolder(dir, types, pairedEndBam)`
- `result_folder`: Output folder for analysis results (default `NULL`, uses libFolder)

**Returns:** a data.frame (template, NOT an experiment object)

## Workflow

```r
# 1. Create template (returns data.frame)
template <- create.experiment(
  dir = "/path/to/bam/files",
  exper = "myExperiment",
  txdb = "/path/to/annotation.gtf",
  fa = "/path/to/genome.fa",
  organism = "Homo sapiens"
)

# 2. Edit in R or spreadsheet
template$X5[6] <- "heart"  # Fix non-unique rows

# 3. Save and reload as experiment object
save.experiment(template, "myExperiment.csv")
df <- read.experiment("myExperiment")
```

## Auto-Detection

The function auto-detects (when set to `"auto"`):
- **libtype**: From filename patterns (RFP, Ribo-seq, RNA, CAGE, etc.)
- **stage**: From filename patterns (tissues, cell lines, timepoints)
- **rep**: Replicate numbers
- **condition**: Treatment conditions (WT, mutant, KO, etc.)
- **fraction**: Fractionation (cyto, mito, etc.)

## read.experiment()

Load experiment from saved csv file or data.frame template.

```r
read.experiment(file,
                in.dir = ORFik::config()["exp"],
                validate = TRUE,
                output.env = .GlobalEnv)
```

**Arguments:**
- `file`: Path to csv file, or a data.frame template from `create.experiment()`
- `in.dir`: Directory to find csv, default `ORFik::config()["exp"]`
- `validate`: logical, default TRUE. Check that all library files exist.
- `output.env`: environment, default `.GlobalEnv`. Where to output loaded libraries.

**Returns:** an ORFik experiment object

## save.experiment()

Save experiment to CSV.

```r
save.experiment(df, file)
```

## Template Functions

```r
# Example templates
ORFik.template.experiment()           # Human example (4 lib types, 16 runs)
ORFik.template.experiment(as.temp = TRUE)  # Return as data.frame template
ORFik.template.experiment.zf()        # Zebrafish example (1 lib, Ribo-seq)
```

Both accept `as.temp` parameter: if TRUE, returns the data.frame template
instead of the experiment object.

## list.experiments()

List all saved experiments.

```r
list.experiments(dir = ORFik::config()["exp"],
                 pattern = "*",
                 libtypeExclusive = NULL,
                 validate = TRUE)
```

Returns a data.table with columns: name, organism, author, libtypes, samples.

## Related Topics
- [overview.md](overview.md) - Experiment class
- [api.md](api.md) - Experiment methods
