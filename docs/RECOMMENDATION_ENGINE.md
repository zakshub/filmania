# Recommendation Engine

## Responsibility

The engine converts user intent and verified cinematic feature data into a ranked set of candidate films with explainable evidence.

Keep it independent of the UI and external metadata providers.

## Inputs

- candidate content records
- verified dimension scores
- active dimensions
- user preference values and weights
- one or more reference films
- exclusions and availability constraints
- model and dataset version

## Two modes

### Mode A — Describe what you want
Compare candidate film vectors against the user's requested preference vector over enabled dimensions.

### Mode B — Start from films you like
Compare candidate vectors against one or more reference film vectors. Evaluate aggregation strategies such as weighted centroid, maximum similarity or rank aggregation. Choose through experiments, not intuition alone.

## Mathematical approach to evaluate

For normalized feature vectors, evaluate weighted distance:

d(u, f) = sqrt( sum_i(w_i * (u_i - f_i)^2) / sum_i(w_i) )

where:
- u_i is the user's target or aggregated reference value
- f_i is the candidate film value
- w_i is the non-negative importance weight
- only valid, enabled dimensions contribute

A normalized similarity can be derived from distance, but the transformation and displayed scale must be documented and validated.

Do not use a formula blindly. Evaluate missing values, score distributions, correlated dimensions and sensitivity.

## Data quality

- Distinguish unknown from neutral.
- Track confidence and source.
- Avoid comparing records with insufficient overlapping dimensions.
- Avoid false precision.
- Version datasets and model parameters.

## Ranking quality

Evaluate:
- relevance
- diversity
- novelty
- popularity bias
- duplicate and franchise concentration
- user feedback
- cold-start behaviour

## Explanation

For each result, expose the strongest contributing dimensions and reference-film relationships. Explain both positive and limiting evidence when useful.

Never generate an explanation that is unsupported by the score data.

## Testing

Use unit tests for normalization, distance, weighting, missing values, exclusions, tie-breaking, reference aggregation and deterministic ranking.

Build a small labelled evaluation set and record how relevance judgements are obtained. Do not claim recommendation quality without evaluation.
