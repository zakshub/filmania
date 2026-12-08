import { ENGINE_MODEL_VERSION, getDimensionsForDomain, isValidScore } from './dimensions.js';
import { computePairwiseSimilarity, similarityToFitScore } from './recommend.js';
import type {
  ComparisonDimensionRow,
  ContentRecord,
  FilmComparisonResult,
  PairwiseComparison,
} from './types.js';

/**
 * Compares 2–4 titles within the same verified dimension domain.
 * Explicitly highlights agreements, contrasts, and missing scores.
 */
export function compareContentItems(items: readonly ContentRecord[]): FilmComparisonResult {
  if (items.length < 2) {
    throw new Error('Comparison requires at least two titles.');
  }
  const bounded = items.slice(0, 4);
  const domain = bounded[0]!.domain;
  if (bounded.some((i) => i.domain !== domain)) {
    throw new Error('Cannot compare titles from different dimension domains (film vs series).');
  }

  const dims = getDimensionsForDomain(domain);
  const rows: ComparisonDimensionRow[] = dims.map((dim) => {
    const values: Record<string, number | null> = {};
    const validVals: number[] = [];
    const missingIds: string[] = [];

    for (const item of bounded) {
      const v = item.scores[dim.key];
      if (isValidScore(v)) {
        values[item.id] = Number(v.toFixed(2));
        validVals.push(v);
      } else {
        values[item.id] = null;
        missingIds.push(item.id);
      }
    }

    const spread =
      validVals.length >= 2
        ? Number((Math.max(...validVals) - Math.min(...validVals)).toFixed(2))
        : null;

    return {
      key: dim.key,
      label: dim.label,
      lowLabel: dim.lowLabel,
      highLabel: dim.highLabel,
      values,
      spread,
      knownCount: validVals.length,
      missingIds,
    };
  });

  const comparableRows = rows.filter((r) => r.spread !== null);
  const strongestAgreements = [...comparableRows]
    .sort((a, b) => (a.spread ?? 99) - (b.spread ?? 99) || a.key.localeCompare(b.key))
    .slice(0, 4);
  const biggestContrasts = [...comparableRows]
    .sort((a, b) => (b.spread ?? -1) - (a.spread ?? -1) || a.key.localeCompare(b.key))
    .slice(0, 4);

  const pairwise: PairwiseComparison[] = [];
  for (let i = 0; i < bounded.length; i++) {
    for (let j = i + 1; j < bounded.length; j++) {
      const a = bounded[i]!;
      const b = bounded[j]!;
      const pair = computePairwiseSimilarity(a, b, undefined, 2);
      if (!pair) continue;
      const closest = [...pair.contributions]
        .sort((x, y) => x.absDelta - y.absDelta)
        .slice(0, 3)
        .map((c) => c.label);
      const diff = [...pair.contributions]
        .sort((x, y) => y.absDelta - x.absDelta)
        .slice(0, 3)
        .map((c) => c.label);
      pairwise.push({
        sourceId: a.id,
        targetId: b.id,
        similarity: pair.similarity,
        fitScore: similarityToFitScore(pair.similarity),
        sharedDimensions: pair.sharedDimensions,
        closestKeys: closest,
        mostDifferentKeys: diff,
      });
    }
  }

  return {
    domain,
    modelVersion: ENGINE_MODEL_VERSION,
    items: bounded,
    dimensions: rows,
    strongestAgreements,
    biggestContrasts,
    pairwise,
  };
}
