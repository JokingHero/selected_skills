# covRle and covRleList Classes

## covRle class definition
```r
setClass("covRle",
         contains = "RleList",
         representation(
           forward = "RleList",
           reverse = "RleList",
           strandMode = "integer"
         ),
         prototype(
           forward = "RleList",
           reverse = "RleList",
           strandMode = integer()   # empty; computed dynamically in constructor
         ))
```
**Slots:**
- `forward`: Forward strand RleList
- `reverse`: Reverse strand RleList
- `strandMode`: integer; 0 = unstranded, 1 = stranded (set by constructor)

### Constructor
```r
covRle(forward = RleList(), reverse = RleList())
```
If `reverse` has length > 0, strandMode is set to 1L; otherwise 0L.

### Accessors
```r
f(x)            # Forward strand RleList
r(x)            # Reverse strand RleList
strandMode(x)   # 0 = unstranded, 1 = stranded
```

### Methods

```r
seqlevels(x)      # Chromosome names (from forward)
seqinfo(x)        # Seqinfo (from forward)
length(x)         # Number of chromosomes
lengths(x)        # Length of each chromosome (named integer vector)
sum(x)            # Sum of coverage per chromosome (matrix with f, r columns)
```

## covRleList
List of covRle objects.

```r
covRleList(list, fraction = names(list))
```
- `list`: a list or List of covRle objects
- `fraction`: character, default `names(list)`. Names for elements.

**Returns:** covRleList object

### Methods
```r
seqlevels(x)         # Chromosome names (from first covRle)
seqinfo(x)           # Seqinfo (from first covRle)
length(x)            # Number of covRle objects in the list
lengths(x)           # Chromosome lengths (from first covRle)
strandMode(x)        # 0 = unstranded, 1 = stranded
```

## Related Topics
- [overview.md](overview.md) - Coverage introduction
- [heatmaps.md](heatmaps.md) - Heatmaps
