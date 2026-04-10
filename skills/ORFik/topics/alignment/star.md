# STAR Alignment

Align reads using STAR aligner.

## Source Files
- `R/STAR.R` - Main alignment functions (662 lines)
- `R/STAR_multiQC.R` - QC reports

## Indexing

### STAR.index()
Create STAR genome index.

```r
STAR.index(arguments, output.dir,
           star.path = STAR.install(),
           max.cpus = min(90, BiocParallel::bpparam()$workers),
           max.ram = 30, SAsparse = 1,
           tmpDirStar = "-", remake = FALSE,
           # ... additional params, see ?STAR.index
           notify_load_existing = TRUE)
```

**Arguments:**
- `arguments`: Named vector with paths (gtf, genome, contaminants, phix, rRNA, tRNA, ncRNA)
- `output.dir`: Where to save index
- `max.ram`: RAM in GB (default 30)
- `SAsparse`: Suffix array sparsity (default 1, use 2 if < 64GB RAM)
- `tmpDirStar`: Temp directory for STAR (default "-" = auto)
- `remake`: Force rebuild index (default FALSE)
- `notify_load_existing`: Print message if using existing index (default TRUE)

**Example:**
```r
arguments <- c(gtf = "/path/to/annotation.gtf",
               genome = "/path/to/genome.fa",
               rRNA = "/path/to/rRNA.fa")
STAR.index(arguments, "/path/to/STAR_index/")
```

### STAR.install()
Install STAR aligner.

```r
STAR.install(folder = "~/bin", version = "2.7.4a")
```

## Alignment

### STAR.align.folder()
Align all files in folder.

```r
STAR.align.folder(input.dir, output.dir, index.dir,
                  star.path = STAR.install(), fastp = install.fastp(),
                  paired.end = FALSE, steps = "tr-ge",
                  adapter.sequence = "auto",
                  max.cpus = min(90, BiocParallel::bpparam()$workers),
                  # ... additional params, see ?STAR.align.folder
                  multiQC = TRUE)
```

**Arguments:**
- `input.dir`: Path to fastq files
- `output.dir`: Output directory for aligned files
- `index.dir`: Path to STAR index folder
- `paired.end`: logical, default FALSE
- `steps`: Alignment steps (default "tr-ge")
- `adapter.sequence`: "auto", "disable", or specific sequence
- `max.cpus`: Max threads, default min(90, available cores)

**Steps:**
- `tr`: Trim reads (fastp)
- `co`: Contaminant depletion (merged)
- `ph`: PhiX depletion
- `rR`: rRNA depletion
- `nc`: ncRNA depletion
- `tR`: tRNA depletion
- `ge`: Genome alignment
- `all`: `tr-co-ge` or `tr-ph-rR-nc-tR-ge`

### STAR.align.single()
Align single library or paired-end pair.

```r
STAR.align.single(file1, file2 = NULL, output.dir, index.dir,
                  star.path = STAR.install(), fastp = install.fastp(),
                  steps = "tr-ge", adapter.sequence = "auto",
                  max.cpus = min(90, BiocParallel::bpparam()$workers),
                  # ... additional params, see ?STAR.align.single
                  keep.index.in.memory = FALSE)
```

**Arguments:**
- `file1`: Fastq/fasta file (R1 if paired)
- `file2`: NULL for single-end, R2 file for paired-end
- `output.dir`: Output directory
- `index.dir`: Path to STAR index folder
- `steps`: Alignment steps (default "tr-ge")
- `keep.index.in.memory`: Keep STAR genome in shared memory (default FALSE)

## Trimming

### install.fastp()
Install fastp trimmer.

```r
install.fastp(folder = "~/bin")
```

## Utilities

### STAR.remove.crashed.genome()
Remove crashed STAR genome from shared memory.

```r
STAR.remove.crashed.genome(index.path, star.path = STAR.install())
```

**Arguments:**
- `index.path`: Path to index folder of genome
- `star.path`: Path to STAR binary

### STAR.allsteps.multiQC()
Generate combined multiQC report from STAR alignment steps.

```r
STAR.allsteps.multiQC(folder, steps = "auto", plot.ext = ".pdf",
                       output.file = file.path(folder, "full_process.csv"))
```

**Arguments:**
- `folder`: Path to main output folder of STAR run
- `steps`: "auto" or manual like "tr-co-ge"

### STAR.multiQC()
Create STAR multiQC plot and table from Log.final.out files.

```r
STAR.multiQC(folder, type = "aligned", plot.ext = ".pdf",
             # ... additional params, see ?STAR.multiQC
             simplified_table = TRUE)
```

## Typical Workflow

```r
# 1. Get annotation
annotation <- getGenomeAndAnnotation("Homo sapiens", ref_dir)

# 2. Create index
STAR.index(annotation, file.path(ref_dir, "STAR_index"))

# 3. Align single pair
STAR.align.single(R1_file, R2_file, output_dir,
                   index.dir = file.path(ref_dir, "STAR_index"))

# 4. Or align all files in folder
STAR.align.folder(fastq_dir, output_dir,
                  file.path(ref_dir, "STAR_index"),
                  steps = "tr-co-ge")
```

## Related Topics
- [../sra/download.md](../sra/download.md) - Download data
- [../qc/overview.md](../qc/overview.md) - QC pipeline
