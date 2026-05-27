
## Live demo

[Open the Netlify deployment](https://lambent-sunshine-48d69c.netlify.app/)

# Dominant TSP Solver

A browser-native approximate TSP solver focused on speed-quality tradeoffs.  
The project combines merged KD + serpentine candidates, multi-start construction, LK-lite local search, and guided escape expansion.

## Highlights
- Dynamic candidate neighborhoods.
- Multi-start construction.
- Bounded 2-opt repair.
- LK-lite improvement loop.
- Guided Local Search escape phase.
- Designed for fast interactive use and reproducible benchmarking.

## Method
The solver uses:
1. Merged geometric candidates from KD-tree nearest neighbors and serpentine locality.
2. Multi-start greedy/regret-lite construction.
3. 2-opt repair over bounded candidate edges.
4. LK-lite local search over a pruned neighborhood.
5. Stagnation escape expansion and GLS-style penalty updates.

## Complexity
The core design is intended to remain near `O(n log n)` in practice when candidate sizes are bounded or slowly growing.

## Benchmark Results
Baseline: MF+2opt  
Hybrid: Dominant Hybrid

| n | MF ops | Hy ops | ratio | quality |
|---|---:|---:|---:|---:|
| 20 | 959 | 2,913 | 3.04x | 2.9% |
| 30 | 2,551 | 4,404 | 1.73x | 3.6% |
| 50 | 7,160 | 7,414 | 1.04x | 3.2% |
| 75 | 17,554 | 11,659 | 0.66x | 7.8% |
| 100 | 34,574 | 16,229 | 0.47x | 8.5% |
| 150 | 76,270 | 26,319 | 0.35x | 9.8% |
| 200 | 149,742 | 37,658 | 0.25x | 10.7% |
| 300 | 348,384 | 60,437 | 0.17x | 10.3% |
| 500 | 1,016,892 | 107,466 | 0.11x | 12.0% |

## Interpretation
- Small instances have overhead from KD-tree construction and multi-start logic.
- The hybrid becomes much faster than the baseline as problem size increases.
- Quality remains within a practical margin, though the gap widens at larger `n`.

## How to run
1. Install dependencies.
2. Run the development server.
3. Click **Single** for one-instance comparison.
4. Click **SCALING TEST** to generate benchmark results.

## Screenshots

### Live site
![Live site](screenshots/live-site.png)

### Single result
![Single result](screenshots/single-result.png)

### Scaling table
![Scaling table](screenshots/scaling-table.png)

## Project status
This is a research prototype aimed at creating a fast, scalable heuristic solver and a publishable algorithmic contribution.

## License
MIT