# Start and Stop Codons

Codon definitions for ORF detection.

## Source File
- `R/find_ORFs.R` (lines 1-81)

## NCBI Genetic Code Tables

### Standard Code (Table 1)
- **Start codons:** ATG, TTG, CTG
- **Stop codons:** TAA, TAG, TGA

### startDefinition(transl_table)
Returns pipe-delimited pattern for start codons.

**IMPORTANT:** The `transl_table` argument is a **vector index**, not the NCBI table number.
For tables 1-6, the index equals the NCBI number. For tables > 6, NCBI tables 7, 8, 15, 17-20 are
omitted from the vector, so index != NCBI number. See the mapping table below.

```r
startDefinition(1)  # "ATG|TTG|CTG" (NCBI table 1, Standard)
startDefinition(2)  # "ATT|ATC|ATA|ATG|GTG" (NCBI table 2, Vertebrate Mito.)
startDefinition(9)  # "TTG|CTG|ATT|ATC|ATA|ATG|GTG" (NCBI table 11, Bacterial)
```

### stopDefinition(transl_table)
Returns pipe-delimited pattern for stop codons.

```r
stopDefinition(1)   # "TAA|TAG|TGA" (NCBI table 1, Standard)
stopDefinition(2)   # "TAA|TAG|AGA|AGG" (NCBI table 2, Vertebrate Mito.)
stopDefinition(6)   # "TGA" (NCBI table 6, Ciliate)
```

## Available Tables (Index → NCBI Table)

| Index | NCBI Table | Name | Start Codons | Stop Codons |
|-------|------------|------|--------------|-------------|
| 1 | 1 | Standard | ATG, TTG, CTG | TAA, TAG, TGA |
| 2 | 2 | Vertebrate Mitochondrial | ATT, ATC, ATA, ATG, GTG | TAA, TAG, AGA, AGG |
| 3 | 3 | Yeast Mitochondrial | ATA, ATG | TAA, TAG |
| 4 | 4 | Mold/Protozoan/Coelenterate Mito. | TTA, TTG, CTG, ATT, ATC, ATA, ATG, GTG | TAA, TAG |
| 5 | 5 | Invertebrate Mitochondrial | TTG, ATT, ATC, ATA, ATG, GTG | TAA, TAG |
| 6 | 6 | Ciliate/Dasycladacean/Hexamita | ATG | TGA |
| 7 | 9 | Echinoderm/Flatworm Mito. | ATG, GTG | TAA, TAG |
| 8 | 10 | Euplotid Nuclear | ATG | TAA, TAG |
| 9 | 11 | Bacterial/Archaeal/Plant Plastid | TTG, CTG, ATT, ATC, ATA, ATG, GTG | TAA, TAG, TGA |
| 10 | 12 | Alternative Yeast Nuclear | CTG, ATG | TAA, TAG, TGA |
| 11 | 13 | Ascidian Mitochondrial | TTG, ATA, ATG, GTG | TAA, TAG |
| 12 | 14 | Alternative Flatworm Mito. | ATG | TAG |
| 13 | 16 | Chlorophycean Mitochondrial | ATG | TGA |
| 14 | 21 | Trematode Mitochondrial | ATG, GTG | TAA, TAG |
| 15 | 22 | Scenedesmus obliquus Mito. | ATG | TCA, TAA, TGA |
| 16 | 23 | Thraustochytrium Mito. | ATT, ATG, GTG | TTA, TAA, TAG, TGA |
| 17 | 24 | Pterobranchia Mitochondrial | TTG, CTG, ATG, GTG | TAA, TAG |
| 18 | 25 | Candidate Div. SR1/Gracilibacteria | TTG, ATG, GTG | TAA, TAG |
| 19 | 26 | Pachysolen tannophilus Nuclear | CTG, ATG | TAA, TAG |

## Usage in ORF Detection

```r
# Standard genetic code (index 1 = NCBI table 1)
findORFs(seqs, startCodon = startDefinition(1),
         stopCodon = stopDefinition(1))

# Bacterial code (index 9 = NCBI table 11)
findORFs(seqs, startCodon = startDefinition(9),
         stopCodon = stopDefinition(9))

# Vertebrate mitochondrial (index 2 = NCBI table 2)
findORFs(seqs, startCodon = startDefinition(2),
         stopCodon = stopDefinition(2))
```

## Related Topics
- [orf_detection.md](orf_detection.md) - ORF finding functions
