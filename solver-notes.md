# Solver Notes

## Current strengths
- Fast scaling for larger instances.
- Browser-friendly.
- Easy to visualize and benchmark.
- Good tradeoff between runtime and solution quality.

## Known limitation
- Quality worsens as candidate pools stay too narrow at larger sizes.
- Small-instance overhead remains noticeable.

## Next research direction
- Add global random candidates.
- Add restart-on-stagnation.
- Add stronger LK-style move depth.
- Test against additional baselines.

## Benchmark note
All results currently reflect the internal MF+2opt baseline comparison from the latest prototype.