import {
  DIMENSION_SCALE_MAX,
  DIMENSION_SCALE_MIN,
  getDimensionsForDomain,
  isValidScore,
} from './dimensions.js';
import type { ContentDomain, ContentRecord, DimensionHistogram } from './types.js';

export function computeDimensionHistograms(
  catalog: readonly ContentRecord[],
  domain: ContentDomain = 'film',
  binCount = 16,
): readonly DimensionHistogram[] {
  const dims = getDimensionsForDomain(domain);
  const items = catalog.filter((c) => c.domain === domain);
  const step = (DIMENSION_SCALE_MAX - DIMENSION_SCALE_MIN) / binCount;
  const binEdges: number[] = [];
  for (let i = 0; i <= binCount; i++) {
    binEdges.push(Number((DIMENSION_SCALE_MIN + i * step).toFixed(3)));
  }

  return dims.map((dim) => {
    const bins = new Array<number>(binCount).fill(0);
    const values: number[] = [];
    let missingCount = 0;

    for (const item of items) {
      const v = item.scores[dim.key];
      if (!isValidScore(v)) {
        missingCount++;
        continue;
      }
      values.push(v);
      const rawIdx = Math.floor((v - DIMENSION_SCALE_MIN) / step);
      const idx = Math.max(0, Math.min(binCount - 1, rawIdx));
      bins[idx] = (bins[idx] ?? 0) + 1;
    }

    if (values.length === 0) {
      return {
        key: dim.key,
        bins,
        binEdges,
        count: 0,
        missingCount,
        mean: null,
        median: null,
        stdDev: null,
      };
    }

    values.sort((a, b) => a - b);
    const mean = values.reduce((acc, n) => acc + n, 0) / values.length;
    const mid = Math.floor(values.length / 2);
    const median =
      values.length % 2 === 0
        ? ((values[mid - 1] ?? 0) + (values[mid] ?? 0)) / 2
        : (values[mid] ?? 0);
    const variance =
      values.reduce((acc, n) => acc + (n - mean) * (n - mean), 0) / values.length;

    return {
      key: dim.key,
      bins,
      binEdges,
      count: values.length,
      missingCount,
      mean: Number(mean.toFixed(2)),
      median: Number(median.toFixed(2)),
      stdDev: Number(Math.sqrt(variance).toFixed(2)),
    };
  });
}

export function computePercentilesForContent(
  target: ContentRecord,
  catalog: readonly ContentRecord[],
): Readonly<Record<string, number | null>> {
  const dims = getDimensionsForDomain(target.domain);
  const peers = catalog.filter((c) => c.domain === target.domain);
  const result: Record<string, number | null> = {};

  for (const dim of dims) {
    const v = target.scores[dim.key];
    if (!isValidScore(v)) {
      result[dim.key] = null;
      continue;
    }
    let below = 0;
    let equal = 0;
    let total = 0;
    for (const peer of peers) {
      const pv = peer.scores[dim.key];
      if (!isValidScore(pv)) continue;
      total++;
      if (pv < v) below++;
      else if (pv === v) equal++;
    }
    if (total === 0) {
      result[dim.key] = null;
    } else {
      result[dim.key] = Math.round(((below + 0.5 * equal) / total) * 100);
    }
  }

  return result;
}
