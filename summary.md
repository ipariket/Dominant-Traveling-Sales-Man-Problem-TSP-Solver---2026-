# Solver Summary

This project explores a fast approximate Traveling Salesman Problem solver designed for browser execution and scalable performance.

## Core idea
Use bounded candidate neighborhoods and multi-start construction to reduce the search space while preserving reasonable solution quality.

## Main components
- KD-tree nearest neighbor candidates.
- Serpentine locality candidates.
- Multi-start greedy/regret-lite construction.
- LK-lite bounded local search.
- Guided escape expansion for stagnation.

## Observed behavior
The method is slower on very small instances due to overhead, but it becomes substantially faster than the baseline at moderate and large `n`.

## Final benchmark table
- At `n=50`, the solver is roughly tied with baseline compute.
- At `n=500`, it uses only `0.11x` the baseline operations.
- Quality loss grows from `2.9%` at `n=20` to `12.0%` at `n=500`.

## Conclusion
The solver is a strong heuristic framework and a good research prototype for approximate TSP solving.