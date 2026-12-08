import {
  ENGINE_MODEL_VERSION,
  getDimensionsForDomain,
  isValidScore,
} from './dimensions.js';
import { computePairwiseSimilarity, similarityToFitScore } from './recommend.js';
import type {
  ContentRecord,
  GraphEdge,
  GraphNeighborhood,
  GraphNode,
} from './types.js';

export interface BuildGraphOptions {
  readonly limit?: number; // neighbor count (default 14, bounded 4..28)
  readonly minCrossEdgeSimilarity?: number; // default 0.78
  readonly maxCrossEdgesPerNode?: number; // default 3 to prevent hairball clutter
  readonly excludeIds?: readonly string[];
  readonly datasetVersion?: string;
}

function extractDominantDimensions(content: ContentRecord): GraphNode['dominantDimensions'] {
  const dims = getDimensionsForDomain(content.domain);
  const scored: { key: string; label: string; value: number; poleLabel: string; abs: number }[] = [];

  for (const dim of dims) {
    const v = content.scores[dim.key];
    if (!isValidScore(v)) continue;
    scored.push({
      key: dim.key,
      label: dim.shortLabel,
      value: Number(v.toFixed(2)),
      poleLabel: v >= 0 ? dim.highLabel : dim.lowLabel,
      abs: Math.abs(v),
    });
  }

  scored.sort((a, b) => b.abs - a.abs || a.key.localeCompare(b.key));
  return scored.slice(0, 3).map(({ key, label, value, poleLabel }) => ({
    key,
    label,
    value,
    poleLabel,
  }));
}

function buildExplainedEdge(
  a: ContentRecord,
  b: ContentRecord,
  kind: GraphEdge['kind'],
): GraphEdge | null {
  const pair = computePairwiseSimilarity(a, b, undefined, 4);
  if (!pair) return null;

  const sortedByCloseness = [...pair.contributions].sort(
    (x, y) => x.absDelta - y.absDelta || x.key.localeCompare(y.key),
  );
  const shared = sortedByCloseness.slice(0, 3).map((c) => ({
    key: c.key,
    label: c.label,
    averageValue: Number(((c.candidateValue + c.targetValue) / 2).toFixed(2)),
    delta: c.absDelta,
  }));

  const sortedByDivergence = [...pair.contributions].sort(
    (x, y) => y.absDelta - x.absDelta || x.key.localeCompare(y.key),
  );
  const topDiv = sortedByDivergence[0];
  const divergingDimension =
    topDiv && topDiv.absDelta >= 1.2
      ? { key: topDiv.key, label: topDiv.label, delta: topDiv.absDelta }
      : null;

  const edgeId = a.id < b.id ? `${a.id}__${b.id}` : `${b.id}__${a.id}`;
  const label =
    shared.length >= 2
      ? `${similarityToFitScore(pair.similarity)}% match · ${shared[0]!.label} & ${shared[1]!.label}`
      : `${similarityToFitScore(pair.similarity)}% profile match`;

  return {
    id: edgeId,
    source: a.id,
    target: b.id,
    similarity: pair.similarity,
    distance: pair.distance,
    kind,
    sharedDimensions: shared,
    divergingDimension,
    label,
    modelVersion: ENGINE_MODEL_VERSION,
  };
}

/**
 * Builds a bounded, non-hairball relationship graph centered on one focal film.
 * Every edge carries verified shared/diverging dimensions from the recommendation model.
 */
export function buildFocalGraph(
  focal: ContentRecord,
  catalog: readonly ContentRecord[],
  options: BuildGraphOptions = {},
): GraphNeighborhood {
  const limit = Math.max(4, Math.min(28, options.limit ?? 14));
  const minCrossSim = options.minCrossEdgeSimilarity ?? 0.78;
  const maxCrossPerNode = options.maxCrossEdgesPerNode ?? 3;
  const excludeSet = new Set(options.excludeIds ?? []);

  const dims = getDimensionsForDomain(focal.domain);
  const dimCount = dims.length;
  const dimKeys = dims.map((d) => d.key);
  const focalVec = new Float64Array(dimCount);
  for (let k = 0; k < dimCount; k++) {
    const v = focal.scores[dimKeys[k]!];
    focalVec[k] = isValidScore(v) ? v : Number.NaN;
  }

  // Phase 1: Fast numeric scan to find top `limit` closest neighbors
  const prelim: { content: ContentRecord; similarity: number }[] = [];
  for (let i = 0; i < catalog.length; i++) {
    const item = catalog[i]!;
    if (item.id === focal.id || item.domain !== focal.domain || excludeSet.has(item.id)) {
      continue;
    }
    const cScores = item.scores;
    let sq = 0;
    let shared = 0;
    for (let k = 0; k < dimCount; k++) {
      const a = focalVec[k]!;
      const b = cScores[dimKeys[k]!];
      if (Number.isNaN(a) || typeof b !== 'number' || !Number.isFinite(b) || b < -4 || b > 4) {
        continue;
      }
      const d = b - a;
      sq += d * d;
      shared++;
    }
    if (shared < 4) continue;
    const dist = Math.sqrt(sq / shared);
    const cov = shared / dimCount;
    const sim = Math.round((1 - Math.min(8, dist) / 8) * (0.9 + 0.1 * cov) * 1e6) / 1e6;
    prelim.push({ content: item, similarity: sim });
  }

  prelim.sort((a, b) => {
    if (b.similarity !== a.similarity) return b.similarity - a.similarity;
    return a.content.canonicalTitle.localeCompare(b.content.canonicalTitle);
  });

  // Phase 2: Construct rich explained edges only for the winning top `limit` neighbors
  const selected: { content: ContentRecord; edge: GraphEdge }[] = [];
  for (const p of prelim.slice(0, limit)) {
    const edge = buildExplainedEdge(focal, p.content, 'focal-neighbor');
    if (edge) selected.push({ content: p.content, edge });
  }
  const edges: GraphEdge[] = selected.map((s) => s.edge);
  const degreeMap = new Map<string, number>();
  degreeMap.set(focal.id, selected.length);
  for (const s of selected) {
    degreeMap.set(s.content.id, 1);
  }

  // Curated cross-links between neighbors: compute all eligible pairs, sort strongest first, cap degree
  const crossCandidates: GraphEdge[] = [];
  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      const a = selected[i]!.content;
      const b = selected[j]!.content;
      const edge = buildExplainedEdge(a, b, 'cross-link');
      if (edge && edge.similarity >= minCrossSim) {
        crossCandidates.push(edge);
      }
    }
  }
  crossCandidates.sort((a, b) => b.similarity - a.similarity || a.id.localeCompare(b.id));

  const crossDegree = new Map<string, number>();
  for (const edge of crossCandidates) {
    const da = crossDegree.get(edge.source) ?? 0;
    const db = crossDegree.get(edge.target) ?? 0;
    if (da >= maxCrossPerNode || db >= maxCrossPerNode) continue;
    edges.push(edge);
    crossDegree.set(edge.source, da + 1);
    crossDegree.set(edge.target, db + 1);
    degreeMap.set(edge.source, (degreeMap.get(edge.source) ?? 0) + 1);
    degreeMap.set(edge.target, (degreeMap.get(edge.target) ?? 0) + 1);
  }

  const nodes: GraphNode[] = [
    {
      id: focal.id,
      content: focal,
      role: 'focal',
      rank: 0,
      similarityToFocus: 1,
      degree: degreeMap.get(focal.id) ?? 0,
      dominantDimensions: extractDominantDimensions(focal),
    },
    ...selected.map((s, idx): GraphNode => ({
      id: s.content.id,
      content: s.content,
      role: 'neighbor',
      rank: idx + 1,
      similarityToFocus: s.edge.similarity,
      degree: degreeMap.get(s.content.id) ?? 1,
      dominantDimensions: extractDominantDimensions(s.content),
    })),
  ];

  return {
    focalId: focal.id,
    domain: focal.domain,
    modelVersion: ENGINE_MODEL_VERSION,
    datasetVersion: options.datasetVersion ?? focal.provenance.datasetVersion,
    nodes,
    edges,
    edgeMappingNote:
      'Edge thickness and opacity map directly to 12-dimension profile similarity (1 - RMSD / 8). Cross-links appear only above threshold and are capped per node for legibility.',
  };
}

/**
 * Builds a relationship constellation connecting a discovery results set (and optional reference seeds).
 */
export function buildResultsGraph(
  items: readonly ContentRecord[],
  referenceIds: readonly string[] = [],
  options: { maxEdgesPerNode?: number; minSimilarity?: number; datasetVersion?: string } = {},
): GraphNeighborhood | null {
  if (items.length === 0) return null;
  const maxPerNode = options.maxEdgesPerNode ?? 3;
  const minSim = options.minSimilarity ?? 0.65;
  const refSet = new Set(referenceIds);
  const focal = items[0]!;
  const bounded = items.slice(0, 22);

  const pairEdges: GraphEdge[] = [];
  for (let i = 0; i < bounded.length; i++) {
    for (let j = i + 1; j < bounded.length; j++) {
      const a = bounded[i]!;
      const b = bounded[j]!;
      const edge = buildExplainedEdge(a, b, 'result-link');
      if (edge) pairEdges.push(edge);
    }
  }
  pairEdges.sort((a, b) => b.similarity - a.similarity || a.id.localeCompare(b.id));

  const keptEdges: GraphEdge[] = [];
  const degree = new Map<string, number>();

  // First ensure every node connects to its single strongest partner in the set (no isolated orphans)
  for (const item of bounded) {
    const best = pairEdges.find((e) => e.source === item.id || e.target === item.id);
    if (best && !keptEdges.some((e) => e.id === best.id)) {
      keptEdges.push(best);
      degree.set(best.source, (degree.get(best.source) ?? 0) + 1);
      degree.set(best.target, (degree.get(best.target) ?? 0) + 1);
    }
  }

  for (const edge of pairEdges) {
    if (edge.similarity < minSim) break;
    if (keptEdges.some((e) => e.id === edge.id)) continue;
    const da = degree.get(edge.source) ?? 0;
    const db = degree.get(edge.target) ?? 0;
    if (da >= maxPerNode || db >= maxPerNode) continue;
    keptEdges.push(edge);
    degree.set(edge.source, da + 1);
    degree.set(edge.target, db + 1);
  }

  const nodes: GraphNode[] = bounded.map((content, idx) => {
    const isRef = refSet.has(content.id);
    const pairToFocal =
      idx === 0 ? 1 : computePairwiseSimilarity(focal, content, undefined, 4)?.similarity ?? 0.5;
    return {
      id: content.id,
      content,
      role: idx === 0 && !isRef ? 'focal' : isRef ? 'reference' : 'result',
      rank: idx,
      similarityToFocus: pairToFocal,
      degree: degree.get(content.id) ?? 0,
      dominantDimensions: extractDominantDimensions(content),
    };
  });

  return {
    focalId: focal.id,
    domain: focal.domain,
    modelVersion: ENGINE_MODEL_VERSION,
    datasetVersion: options.datasetVersion ?? focal.provenance.datasetVersion,
    nodes,
    edges: keptEdges,
    edgeMappingNote:
      'Constellation of top discovery results. Every node links to its closest partner(s) in the set; stroke weight encodes 12-dimension similarity.',
  };
}
