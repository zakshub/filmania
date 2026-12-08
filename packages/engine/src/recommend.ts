import {
  DIMENSION_SCALE_SPAN,
  ENGINE_MODEL_VERSION,
  clampScore,
  describeScorePosition,
  getDimensionMap,
  getDimensionsForDomain,
  isValidScore,
} from './dimensions.js';
import type {
  AggregationStrategy,
  ConfidenceLevel,
  ContentDomain,
  ContentRecord,
  DimensionContribution,
  DimensionDefinition,
  DiscoveryResponse,
  PreferenceDiscoveryRequest,
  RecommendationExplanation,
  RecommendationItem,
  ReferenceContribution,
  ReferenceDiscoveryRequest,
} from './types.js';

/**
 * Converts a weighted RMS distance on [-4, +4] (span = 8) to a normalized closeness in [0, 1].
 * Matches MooreMetrics' documented transform: closeness = 1 - distance / 8.
 */
export function distanceToSimilarity(distance: number): number {
  const clamped = Math.max(0, Math.min(DIMENSION_SCALE_SPAN, distance));
  return Math.round((1 - clamped / DIMENSION_SCALE_SPAN) * 1e6) / 1e6;
}

export function similarityToFitScore(similarity: number): number {
  return Math.max(0, Math.min(100, Math.round(similarity * 100)));
}

/**
 * Pairwise weighted RMS distance & similarity between two content records in the same domain.
 * Returns null if fewer than minOverlap dimensions have valid scores on both records.
 */
export function computePairwiseSimilarity(
  a: ContentRecord,
  b: ContentRecord,
  weights?: Readonly<Record<string, number>>,
  minOverlap = 3,
): {
  similarity: number;
  distance: number;
  sharedDimensions: number;
  contributions: DimensionContribution[];
  missingKeys: string[];
} | null {
  if (a.domain !== b.domain) return null;
  const dims = getDimensionsForDomain(a.domain);
  let weightedSqSum = 0;
  let totalWeight = 0;
  const contributions: DimensionContribution[] = [];
  const missingKeys: string[] = [];

  for (const dim of dims) {
    const va = a.scores[dim.key];
    const vb = b.scores[dim.key];
    const w = weights?.[dim.key] ?? 1;
    if (w <= 0) continue;
    if (!isValidScore(va) || !isValidScore(vb)) {
      missingKeys.push(dim.key);
      continue;
    }
    const delta = vb - va;
    const absDelta = Math.abs(delta);
    weightedSqSum += w * delta * delta;
    totalWeight += w;
    contributions.push({
      key: dim.key,
      label: dim.label,
      candidateValue: Number(vb.toFixed(2)),
      targetValue: Number(va.toFixed(2)),
      delta: Number(delta.toFixed(2)),
      absDelta: Number(absDelta.toFixed(2)),
      weight: w,
      alignment: Number((1 - absDelta / DIMENSION_SCALE_SPAN).toFixed(4)),
      directionPhrase: describeScorePosition(dim, vb),
    });
  }

  if (contributions.length < minOverlap || totalWeight <= 0) {
    return null;
  }

  const distance = Math.sqrt(weightedSqSum / totalWeight);
  const coverageRatio = dims.length > 0 ? contributions.length / dims.length : 1;
  const rawSimilarity = distanceToSimilarity(distance);
  const adjustedSimilarity = Number((rawSimilarity * (0.9 + 0.1 * coverageRatio)).toFixed(6));
  return {
    similarity: adjustedSimilarity,
    distance: Number(distance.toFixed(4)),
    sharedDimensions: contributions.length,
    contributions,
    missingKeys,
  };
}

function deriveConfidence(
  coverageRatio: number,
  comparedCount: number,
  synthetic: boolean,
  similarity: number,
  refAgreement?: number,
): { confidence: ConfidenceLevel; reason: string } {
  const sourceClause = synthetic
    ? 'Computed from clearly labelled synthetic test fixtures.'
    : 'Scores are model-generated estimates on verified dimensions, not editorial reviews.';
  const fit = similarityToFitScore(similarity);

  if (coverageRatio < 0.6 || comparedCount < 1) {
    return {
      confidence: 'low',
      reason: `Limited dimension overlap (${comparedCount} compared; ${Math.round(coverageRatio * 100)}% coverage). ${sourceClause}`,
    };
  }
  if (similarity < 0.5) {
    return {
      confidence: 'low',
      reason: `Weak alignment (${fit}/100 closeness) across active dimensions; requested preferences may be in tension or rare in this catalogue. ${sourceClause}`,
    };
  }
  if (refAgreement !== undefined && refAgreement < 0.55) {
    return {
      confidence: 'medium',
      reason: `Selected reference films diverge significantly in profile; this title bridges part of the set. ${sourceClause}`,
    };
  }
  if (similarity < 0.68) {
    return {
      confidence: 'medium',
      reason: `Moderate alignment (${fit}/100 closeness) despite ${Math.round(coverageRatio * 100)}% coverage; notable dimensional trade-offs remain. ${sourceClause}`,
    };
  }
  if (coverageRatio >= 0.9 && comparedCount >= 2) {
    return {
      confidence: 'high',
      reason: `Strong alignment (${fit}/100 closeness) with full or near-full overlap across ${comparedCount} verified dimensions. ${sourceClause}`,
    };
  }
  return {
    confidence: 'medium',
    reason: `Compared on ${comparedCount} verified dimension${comparedCount === 1 ? '' : 's'} (${Math.round(coverageRatio * 100)}% coverage). ${sourceClause}`,
  };
}

function buildPreferenceExplanation(
  candidate: ContentRecord,
  contributions: readonly DimensionContribution[],
  missingKeys: readonly string[],
  dimMap: ReadonlyMap<string, DimensionDefinition>,
  requestedCount: number,
  similarity: number,
  contextApplied: { readonly name: string; readonly strength: number } | null,
): RecommendationExplanation {
  const sortedByCloseness = [...contributions].sort((a, b) => {
    if (a.absDelta !== b.absDelta) return a.absDelta - b.absDelta;
    if (b.weight !== a.weight) return b.weight - a.weight;
    return a.key.localeCompare(b.key);
  });

  const matched = sortedByCloseness.filter((c) => c.absDelta <= 1.75).slice(0, 4);
  const topMatched = matched.length > 0 ? matched : sortedByCloseness.slice(0, 2);

  const differing = [...contributions]
    .filter((c) => c.absDelta > 1.25)
    .sort((a, b) => b.absDelta - a.absDelta || a.key.localeCompare(b.key))
    .slice(0, 3);

  const influencing = [...contributions]
    .sort((a, b) => b.weight - a.weight || a.absDelta - b.absDelta)
    .slice(0, 4)
    .map((c) => {
      const weightTag = c.weight >= 2.5 ? 'essential' : c.weight >= 1.5 ? 'high weight' : 'active';
      return `${c.label} (target ${c.targetValue >= 0 ? '+' : ''}${c.targetValue.toFixed(1)}, ${weightTag})`;
    });
  if (contextApplied) {
    influencing.push(`Temporary context "${contextApplied.name}" (${Math.round(contextApplied.strength * 100)}% blend)`);
  }

  const missingLabels = missingKeys.map((k) => dimMap.get(k)?.label ?? k);
  const coverageRatio = requestedCount > 0 ? contributions.length / requestedCount : 0;
  const { confidence, reason } = deriveConfidence(
    coverageRatio,
    contributions.length,
    candidate.provenance.synthetic,
    similarity,
  );

  const matchNames = topMatched.slice(0, 2).map((m) => m.label.toLowerCase());
  const diffNote =
    differing.length > 0
      ? `; differs most on ${differing[0]!.label.toLowerCase()} (${differing[0]!.delta >= 0 ? '+' : ''}${differing[0]!.delta.toFixed(1)} from target)`
      : '';
  const missingNote =
    missingLabels.length > 0 ? `; ${missingLabels.length} requested dimension(s) unrated` : '';

  const summary =
    matchNames.length > 0
      ? `Closest alignment on ${matchNames.join(' and ')}${diffNote}${missingNote}.`
      : `Ranked on ${contributions.length} active dimension(s)${missingNote}.`;

  return {
    mode: 'preferences',
    summary,
    matchedDimensions: topMatched,
    differingDimensions: differing,
    missingDimensions: missingLabels,
    influencingPreferences: influencing,
    referenceContributions: [],
    confidence,
    confidenceReason: reason,
    coverage: {
      compared: contributions.length,
      requested: requestedCount,
      ratio: Number(coverageRatio.toFixed(3)),
    },
    provenanceNote: candidate.provenance.synthetic
      ? 'Synthetic fixture data — for testing only.'
      : `Source: ${candidate.provenance.provider} (${candidate.provenance.datasetVersion}). Model-generated dimension estimates.`,
  };
}

/**
 * Mode A — Describe what you want.
 * Deterministic weighted RMS distance across enabled verified dimensions only.
 * Disabled dimensions have zero effect; missing candidate scores are never treated as 0/neutral.
 */
export function recommendByPreferences(
  catalog: readonly ContentRecord[],
  request: PreferenceDiscoveryRequest,
  datasetVersion = 'unknown',
): DiscoveryResponse {
  const domain: ContentDomain = request.domain ?? 'film';
  const dimMap = getDimensionMap(domain);
  const limit = Math.max(1, Math.min(100, request.limit ?? 20));
  const minCoverageRatio = request.minCoverageRatio ?? 0.5;
  const excludeSet = new Set(request.excludeIds ?? []);
  const notices: string[] = [];

  // Normalize active preferences — ignore disabled or unknown keys explicitly.
  const activePrefs: { key: string; dim: DimensionDefinition; target: number; weight: number }[] = [];
  const seenKeys = new Set<string>();

  for (const pref of request.preferences) {
    if (!pref.enabled) continue;
    const dim = dimMap.get(pref.key);
    if (!dim) {
      notices.push(`Ignored unknown dimension key "${pref.key}" for domain "${domain}".`);
      continue;
    }
    if (seenKeys.has(pref.key)) continue;
    seenKeys.add(pref.key);
    const weight = pref.weight === undefined ? 1 : Math.max(0, Number(pref.weight));
    if (weight <= 0) continue;
    let target = clampScore(pref.target);

    if (request.contextBlend && isValidScore(request.contextBlend.targets[pref.key])) {
      const s = Math.max(0, Math.min(1, request.contextBlend.strength));
      const ctxVal = request.contextBlend.targets[pref.key]!;
      target = clampScore(target * (1 - s) + ctxVal * s);
    }

    activePrefs.push({ key: pref.key, dim, target, weight });
  }

  // If a context blend specifies dimensions that weren't explicitly turned on, blend them softly when requested
  if (request.contextBlend && activePrefs.length === 0) {
    for (const [k, v] of Object.entries(request.contextBlend.targets)) {
      const dim = dimMap.get(k);
      if (!dim || !isValidScore(v)) continue;
      activePrefs.push({ key: k, dim, target: clampScore(v), weight: Math.max(0.25, request.contextBlend.strength) });
    }
  }

  if (activePrefs.length === 0) {
    return {
      mode: 'preferences',
      domain,
      modelVersion: ENGINE_MODEL_VERSION,
      datasetVersion,
      activeDimensionCount: 0,
      contextApplied: request.contextBlend
        ? { name: request.contextBlend.name, strength: request.contextBlend.strength }
        : null,
      totalEligible: 0,
      insufficientDataCount: 0,
      results: [],
      notices: ['Turn on at least one dimension to compute matches.'],
    };
  }

  const domainCatalog = catalog.filter((c) => c.domain === domain && !excludeSet.has(c.id));

  // Phase 1: Ultra-fast numeric scoring pass (avoids allocating strings/explanations for 12,900+ non-winning items)
  interface PrefCandidateScore {
    content: ContentRecord;
    similarity: number;
    distance: number;
    coverageRatio: number;
  }
  const scored: PrefCandidateScore[] = [];
  let insufficientDataCount = 0;
  const activeCount = activePrefs.length;

  for (let idx = 0; idx < domainCatalog.length; idx++) {
    const candidate = domainCatalog[idx]!;
    const cScores = candidate.scores;
    let weightedSqSum = 0;
    let totalWeight = 0;
    let compared = 0;

    for (let p = 0; p < activeCount; p++) {
      const pref = activePrefs[p]!;
      const val = cScores[pref.key];
      if (typeof val !== 'number' || !Number.isFinite(val) || val < -4 || val > 4) continue;
      const delta = val - pref.target;
      weightedSqSum += pref.weight * delta * delta;
      totalWeight += pref.weight;
      compared++;
    }

    const coverageRatio = compared / activeCount;
    if (compared === 0 || coverageRatio < minCoverageRatio || totalWeight <= 0) {
      insufficientDataCount++;
      continue;
    }

    const distance = Math.sqrt(weightedSqSum / totalWeight);
    const rawSimilarity = distanceToSimilarity(distance);
    const coverageAdjustedSimilarity =
      Math.round(rawSimilarity * (0.9 + 0.1 * coverageRatio) * 1e6) / 1e6;
    scored.push({
      content: candidate,
      similarity: coverageAdjustedSimilarity,
      distance: Math.round(distance * 1e4) / 1e4,
      coverageRatio,
    });
  }

  scored.sort((a, b) => {
    if (b.similarity !== a.similarity) return b.similarity - a.similarity;
    if (b.coverageRatio !== a.coverageRatio) return b.coverageRatio - a.coverageRatio;
    const titleCmp = a.content.canonicalTitle.localeCompare(b.content.canonicalTitle);
    if (titleCmp !== 0) return titleCmp;
    return a.content.id.localeCompare(b.content.id);
  });

  // Phase 2: Build rich, strictly data-grounded explanations ONLY for the top `limit` winners
  const winners = scored.slice(0, limit);
  const top: RecommendationItem[] = winners.map((winner, idx) => {
    const contributions: DimensionContribution[] = [];
    const missingKeys: string[] = [];

    for (const pref of activePrefs) {
      const val = winner.content.scores[pref.key];
      if (!isValidScore(val)) {
        missingKeys.push(pref.key);
        continue;
      }
      const delta = val - pref.target;
      const absDelta = Math.abs(delta);
      contributions.push({
        key: pref.key,
        label: pref.dim.label,
        candidateValue: Number(val.toFixed(2)),
        targetValue: Number(pref.target.toFixed(2)),
        delta: Number(delta.toFixed(2)),
        absDelta: Number(absDelta.toFixed(2)),
        weight: pref.weight,
        alignment: Number((1 - absDelta / DIMENSION_SCALE_SPAN).toFixed(4)),
        directionPhrase: describeScorePosition(pref.dim, val),
      });
    }

    const explanation = buildPreferenceExplanation(
      winner.content,
      contributions,
      missingKeys,
      dimMap,
      activeCount,
      winner.similarity,
      request.contextBlend
        ? { name: request.contextBlend.name, strength: request.contextBlend.strength }
        : null,
    );

    return {
      rank: idx + 1,
      content: winner.content,
      fitScore: similarityToFitScore(winner.similarity),
      similarity: winner.similarity,
      distance: winner.distance,
      explanation,
    };
  });

  if (insufficientDataCount > 0) {
    notices.push(
      `${insufficientDataCount} title(s) were omitted because they lacked verified scores on enough active dimensions.`,
    );
  }
  if (top.length > 0 && top[0]!.similarity < 0.62) {
    notices.push(
      'No title in the active catalogue closely satisfies all selected preferences simultaneously — results reflect the closest available compromises.',
    );
  }

  return {
    mode: 'preferences',
    domain,
    modelVersion: ENGINE_MODEL_VERSION,
    datasetVersion,
    activeDimensionCount: activePrefs.length,
    contextApplied: request.contextBlend
      ? { name: request.contextBlend.name, strength: request.contextBlend.strength }
      : null,
    totalEligible: scored.length,
    insufficientDataCount,
    results: top,
    notices,
  };
}

/**
 * Mode B — Start from films you like.
 * Ranks candidates against 1–10 reference films with explicit per-reference attribution.
 * Uses a two-phase numeric-first pass for sub-50ms latency across 13,000+ titles.
 */
export function recommendFromReferences(
  catalog: readonly ContentRecord[],
  request: ReferenceDiscoveryRequest,
  datasetVersion = 'unknown',
): DiscoveryResponse {
  const domain: ContentDomain = request.domain ?? 'film';
  const strategy: AggregationStrategy = request.strategy ?? 'mean-similarity';
  const limit = Math.max(1, Math.min(100, request.limit ?? 20));
  const minShared = request.minSharedDimensions ?? 4;
  const dims = getDimensionsForDomain(domain);
  const dimCount = dims.length;
  const dimKeys = dims.map((d) => d.key);
  const dimMap = getDimensionMap(domain);
  const notices: string[] = [];

  const byId = new Map<string, ContentRecord>();
  for (const item of catalog) {
    if (item.domain === domain) byId.set(item.id, item);
  }

  const uniqueRefIds = Array.from(new Set(request.referenceIds)).slice(0, 10);
  if (request.referenceIds.length > 10) {
    notices.push('Limited to the first 10 reference titles.');
  }

  const matchedRefs: ContentRecord[] = [];
  const unmatchedRefIds: string[] = [];
  for (const id of uniqueRefIds) {
    const rec = byId.get(id);
    if (rec) matchedRefs.push(rec);
    else unmatchedRefIds.push(id);
  }

  if (matchedRefs.length === 0) {
    return {
      mode: 'references',
      domain,
      modelVersion: ENGINE_MODEL_VERSION,
      datasetVersion,
      strategy,
      activeDimensionCount: dimCount,
      matchedReferences: [],
      unmatchedReferenceIds: unmatchedRefIds,
      totalEligible: 0,
      insufficientDataCount: 0,
      results: [],
      notices: ['Select at least one verified film from the catalogue to discover related titles.'],
    };
  }

  const excludeSet = new Set<string>([...(request.excludeIds ?? []), ...matchedRefs.map((r) => r.id)]);

  // Pre-extract numeric reference vectors & centroid targets/weights into typed arrays
  const refVectors: Float64Array[] = matchedRefs.map((ref) => {
    const arr = new Float64Array(dimCount);
    for (let k = 0; k < dimCount; k++) {
      const v = ref.scores[dimKeys[k]!];
      arr[k] = isValidScore(v) ? v : Number.NaN;
    }
    return arr;
  });

  const centroidTargets = new Float64Array(dimCount);
  const centroidWeights = new Float64Array(dimCount);
  let validCentroidDimCount = 0;
  let agreementSum = 0;

  for (let k = 0; k < dimCount; k++) {
    let sum = 0;
    let count = 0;
    for (let r = 0; r < refVectors.length; r++) {
      const v = refVectors[r]![k]!;
      if (!Number.isNaN(v)) {
        sum += v;
        count++;
      }
    }
    if (count === 0) {
      centroidTargets[k] = Number.NaN;
      centroidWeights[k] = 0;
      continue;
    }
    const mean = sum / count;
    let sqVar = 0;
    for (let r = 0; r < refVectors.length; r++) {
      const v = refVectors[r]![k]!;
      if (!Number.isNaN(v)) {
        const diff = v - mean;
        sqVar += diff * diff;
      }
    }
    const std = Math.sqrt(sqVar / count);
    const agreement = Math.max(0.25, 1 - std / 4);
    centroidTargets[k] = Number(mean.toFixed(3));
    centroidWeights[k] = Number(agreement.toFixed(3));
    agreementSum += agreement;
    validCentroidDimCount++;
  }
  const overallRefAgreement = validCentroidDimCount > 0 ? agreementSum / validCentroidDimCount : 1;

  // Phase 1: Fast numeric scoring across the entire catalogue
  interface RefCandidateScore {
    content: ContentRecord;
    similarity: number;
    distance: number;
    coverageRatio: number;
  }
  const scored: RefCandidateScore[] = [];
  let insufficientDataCount = 0;
  const candVec = new Float64Array(dimCount);
  const refCount = refVectors.length;

  for (const candidate of byId.values()) {
    if (excludeSet.has(candidate.id)) continue;
    const cScores = candidate.scores;
    for (let k = 0; k < dimCount; k++) {
      const v = cScores[dimKeys[k]!];
      candVec[k] = typeof v === 'number' && Number.isFinite(v) && v >= -4 && v <= 4 ? v : Number.NaN;
    }

    // Check centroid overlap first
    let centroidSqSum = 0;
    let centroidWeightSum = 0;
    let centroidCompared = 0;
    for (let k = 0; k < dimCount; k++) {
      const target = centroidTargets[k]!;
      const cv = candVec[k]!;
      if (Number.isNaN(target) || Number.isNaN(cv)) continue;
      const w = centroidWeights[k]!;
      const d = cv - target;
      centroidSqSum += w * d * d;
      centroidWeightSum += w;
      centroidCompared++;
    }
    if (centroidCompared < minShared || centroidWeightSum <= 0) {
      insufficientDataCount++;
      continue;
    }

    let validRefMatches = 0;
    let sumSim = 0;
    let maxSim = -1;

    for (let r = 0; r < refCount; r++) {
      const rv = refVectors[r]!;
      let sq = 0;
      let shared = 0;
      for (let k = 0; k < dimCount; k++) {
        const a = rv[k]!;
        const b = candVec[k]!;
        if (Number.isNaN(a) || Number.isNaN(b)) continue;
        const d = b - a;
        sq += d * d;
        shared++;
      }
      if (shared < minShared) continue;
      const dist = Math.sqrt(sq / shared);
      const cov = shared / dimCount;
      const rawSim = distanceToSimilarity(dist);
      const adjSim = Math.round(rawSim * (0.9 + 0.1 * cov) * 1e6) / 1e6;
      validRefMatches++;
      sumSim += adjSim;
      if (adjSim > maxSim) maxSim = adjSim;
    }

    if (validRefMatches === 0) {
      insufficientDataCount++;
      continue;
    }

    let aggregateSim: number;
    let effectiveDistance: number;

    if (strategy === 'centroid') {
      effectiveDistance = Math.sqrt(centroidSqSum / centroidWeightSum);
      aggregateSim = distanceToSimilarity(effectiveDistance);
    } else if (strategy === 'max-similarity') {
      aggregateSim = maxSim;
      effectiveDistance = DIMENSION_SCALE_SPAN * (1 - aggregateSim);
    } else {
      aggregateSim = Math.round((sumSim / refCount) * 1e6) / 1e6;
      effectiveDistance = DIMENSION_SCALE_SPAN * (1 - aggregateSim);
    }

    scored.push({
      content: candidate,
      similarity: Math.round(aggregateSim * 1e6) / 1e6,
      distance: Math.round(effectiveDistance * 1e4) / 1e4,
      coverageRatio: validCentroidDimCount > 0 ? centroidCompared / validCentroidDimCount : 0,
    });
  }

  scored.sort((a, b) => {
    if (b.similarity !== a.similarity) return b.similarity - a.similarity;
    if (b.coverageRatio !== a.coverageRatio) return b.coverageRatio - a.coverageRatio;
    const titleCmp = a.content.canonicalTitle.localeCompare(b.content.canonicalTitle);
    if (titleCmp !== 0) return titleCmp;
    return a.content.id.localeCompare(b.content.id);
  });

  // Phase 2: Build rich per-reference & per-dimension explanations ONLY for top `limit` winners
  const top: RecommendationItem[] = scored.slice(0, limit).map((winner, idx) => {
    const candidate = winner.content;
    const refContribs: ReferenceContribution[] = [];
    for (const ref of matchedRefs) {
      const pair = computePairwiseSimilarity(ref, candidate, undefined, minShared);
      if (!pair) continue;
      const topShared = [...pair.contributions]
        .sort((a, b) => a.absDelta - b.absDelta)
        .slice(0, 3)
        .map((c) => c.label);
      refContribs.push({
        referenceId: ref.id,
        referenceTitle: ref.displayTitle,
        similarity: pair.similarity,
        sharedDimensions: pair.sharedDimensions,
        strongestSharedKeys: topShared,
      });
    }
    refContribs.sort((a, b) => b.similarity - a.similarity || a.referenceTitle.localeCompare(b.referenceTitle));

    const contributions: DimensionContribution[] = [];
    const missingKeys: string[] = [];
    for (let k = 0; k < dimCount; k++) {
      const dim = dims[k]!;
      const target = centroidTargets[k]!;
      const w = centroidWeights[k]!;
      if (Number.isNaN(target)) continue;
      const val = candidate.scores[dim.key];
      if (!isValidScore(val)) {
        missingKeys.push(dim.key);
        continue;
      }
      const delta = val - target;
      const absDelta = Math.abs(delta);
      contributions.push({
        key: dim.key,
        label: dim.label,
        candidateValue: Number(val.toFixed(2)),
        targetValue: Number(target.toFixed(2)),
        delta: Number(delta.toFixed(2)),
        absDelta: Number(absDelta.toFixed(2)),
        weight: w,
        alignment: Number((1 - absDelta / DIMENSION_SCALE_SPAN).toFixed(4)),
        directionPhrase: describeScorePosition(dim, val),
      });
    }

    const sortedByCloseness = [...contributions].sort(
      (a, b) => a.absDelta - b.absDelta || b.weight - a.weight || a.key.localeCompare(b.key),
    );
    const matchedDims = sortedByCloseness.filter((c) => c.absDelta <= 1.5).slice(0, 4);
    const topMatched = matchedDims.length > 0 ? matchedDims : sortedByCloseness.slice(0, 2);

    const differing = [...contributions]
      .filter((c) => c.absDelta > 1.5)
      .sort((a, b) => b.absDelta - a.absDelta || a.key.localeCompare(b.key))
      .slice(0, 3);

    const coverageRatio = validCentroidDimCount > 0 ? contributions.length / validCentroidDimCount : 0;
    const { confidence, reason } = deriveConfidence(
      coverageRatio,
      contributions.length,
      candidate.provenance.synthetic,
      winner.similarity,
      matchedRefs.length > 1 ? overallRefAgreement : undefined,
    );

    const topRef = refContribs[0]!;
    const sharedPhrase = topMatched
      .slice(0, 2)
      .map((d) => d.label.toLowerCase())
      .join(' and ');
    const diffPhrase =
      differing.length > 0
        ? `; diverges most on ${differing[0]!.label.toLowerCase()}`
        : '';

    const summary =
      matchedRefs.length === 1
        ? `Closely echoes ${topRef.referenceTitle} on ${sharedPhrase}${diffPhrase}.`
        : `Strongest link to ${topRef.referenceTitle} (${similarityToFitScore(topRef.similarity)}% profile closeness) via ${sharedPhrase}${diffPhrase}.`;

    const explanation: RecommendationExplanation = {
      mode: 'references',
      summary,
      matchedDimensions: topMatched,
      differingDimensions: differing,
      missingDimensions: missingKeys.map((k) => dimMap.get(k)?.label ?? k),
      influencingPreferences: refContribs.slice(0, 4).map(
        (r) => `${r.referenceTitle} (${similarityToFitScore(r.similarity)}% closeness)`,
      ),
      referenceContributions: refContribs,
      confidence,
      confidenceReason: reason,
      coverage: {
        compared: contributions.length,
        requested: validCentroidDimCount,
        ratio: Number(coverageRatio.toFixed(3)),
      },
      provenanceNote: candidate.provenance.synthetic
        ? 'Synthetic fixture data — for testing only.'
        : `Source: ${candidate.provenance.provider} (${candidate.provenance.datasetVersion}). Computed over verified 12-dimension profiles (${strategy}).`,
    };

    return {
      rank: idx + 1,
      content: candidate,
      fitScore: similarityToFitScore(winner.similarity),
      similarity: winner.similarity,
      distance: winner.distance,
      explanation,
    };
  });

  if (unmatchedRefIds.length > 0) {
    notices.push(`Could not find ${unmatchedRefIds.length} reference ID(s) in the active catalogue.`);
  }
  if (matchedRefs.length > 1 && overallRefAgreement < 0.65) {
    notices.push(
      'Your selected reference films span very different profiles. Try "Broad Union (Max)" to explore around each title separately.',
    );
  }

  return {
    mode: 'references',
    domain,
    modelVersion: ENGINE_MODEL_VERSION,
    datasetVersion,
    strategy,
    activeDimensionCount: dimCount,
    matchedReferences: matchedRefs.map((r) => ({
      id: r.id,
      displayTitle: r.displayTitle,
      releaseYear: r.releaseYear,
    })),
    unmatchedReferenceIds: unmatchedRefIds,
    totalEligible: scored.length,
    insufficientDataCount,
    results: top,
    notices,
  };
}
