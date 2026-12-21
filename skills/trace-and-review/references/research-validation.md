# Verify research results

For each main claim, write down what the output should measure before inspecting the calculated value. Cite the protocol, methods, data dictionary, README or runner instruction. Treat code as evidence of what happened. When sources disagree about what should happen, stop and ask.

## Follow one observation through the analysis

- Identify what one row represents at each stage. Distinguish participants, samples, technical replicates and repeated measurements. Compare the number of independent units contributing to each group with the design.
- Match IDs and labels against source metadata. Check alignment before assigning labels by position. Compare exclusions across groups and account for missing observations.
- State the numerator, denominator, units, normalization axis, weights, reference level and contrast direction where applicable.
- Trace a reported number into its table or figure. Check the plotted subset, transformations, group labels, axis units, uncertainty bars and correspondence with the statistical comparison.

## Try to disprove the result

Check each principal result with a small hand calculation or a separate calculation from source observations. Choose an example where a plausible bug would change the answer. Reusing the production transformation to compute the expected value tests nothing about that transformation.

Suppose the methods specify treated mean minus control mean. Treated values 12 and 14 average 13. Controls 2 and 4 average 3. Expect +10. A subtraction by sorted group position can give -10 while every structural check passes.

Adapt the call to the actual project entry point. Run these checks in the review harness or behind TRACE. Use permutation only when row order should be irrelevant.

```r
d <- data.frame(group = c("treated", "treated", "control", "control"), y = c(12, 14, 2, 4))
stopifnot(project_effect(d) == 10, project_effect(d[c(4, 1, 3, 2), ]) == 10)
```

```python
d = pd.DataFrame({"group": ["treated", "treated", "control", "control"], "y": [12, 14, 2, 4]})
for sample in (d, d.iloc[[3, 0, 2, 1]]):
    if project_effect(sample) != 10:
        raise AssertionError("Expected treated minus control = +10")
```

Other useful probes include reordering metadata independently of the assay, unequal group sizes to distinguish weighting rules, or checking conservation of totals across a reshape. For a time series verify chronological order instead of demanding permutation invariance.

A miniature example tests calculation logic. To verify a reported value, independently recompute it on the relevant real inputs. State exactly which values were checked and which remain unverified.

## Flag statistical concerns

Look for dependent observations counted as independent, confounding, train/test leakage, inconsistent correction families or a mismatch between the stated question and model. Explain the possible effect and evidence needed to resolve it. Leave methodological choices to the runner. Stop if a decision is needed to continue.
