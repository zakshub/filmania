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
  return Number((1 - clamped / DIMENSION_SCALE_SPAN).toFixed(6));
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
  refAgreement?: number,
): { confidence: ConfidenceLevel; reason: string } {
  const sourceClause = synthetic
    ? 'Computed from clearly labelled synthetic test fixtures.'
    : 'Scores are model-generated estimates on verified dimensions, not editorial reviews.';

  if (coverageRatio < 0.6 || comparedCount < 1) {
    return {
      confidence: 'low',
      reason: `Limited dimension overlap (${comparedCount} compared; ${Math.round(coverageRatio * 100)}% coverage). ${sourceClause}`,
    };
  }
  if (refAgreement !== undefined && refAgreement < 0.55) {
    return {
      confidence: 'medium',
      reason: `Selected reference films diverge significantly in profile; this title bridges part of the set. ${sourceClause}`,
    };
  }
  if (coverageRatio >= 0.9 && comparedCount >= 2) {
    return {
      confidence: 'high',
      reason: `Full or near-full overlap across ${comparedCount} verified dimensions. ${sourceClause}`,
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

function deterministicResultSort(a: RecommendationItem, b: RecommendationItem): number {
  if (b.similarity !== a.similarity) return b.similarity - a.similarity;
  if (b.explanation.coverage.ratio !== a.explanation.coverage.ratio) {
    return b.explanation.coverage.ratio - a.explanation.coverage.ratio;
  }
  const titleCmp = a.content.canonicalTitle.localeCompare(b.content.canonicalTitle);
  if (titleCmp !== 0) return titleCmp;
  return a.content.id.localeCompare(b.content.id);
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
  const scored: RecommendationItem[] = [];
  let insufficientDataCount = 0;

  for (const candidate of domainCatalog) {
    let weightedSqSum = 0;
    let totalWeight = 0;
    const contributions: DimensionContribution[] = [];
    const missingKeys: string[] = [];

    for (const pref of activePrefs) {
      const val = candidate.scores[pref.key];
      if (!isValidScore(val)) {
        missingKeys.push(pref.key);
        continue;
      }
      const delta = val - pref.target;
      const absDelta = Math.abs(delta);
      weightedSqSum += pref.weight * delta * delta;
      totalWeight += pref.weight;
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

    const coverageRatio = contributions.length / activePrefs.length;
    if (contributions.length === 0 || coverageRatio < minCoverageRatio || totalWeight <= 0) {
      insufficientDataCount++;
      continue;
    }

    const distance = Math.sqrt(weightedSqSum / totalWeight);
    // Slight deterministic penalty for incomplete coverage so partial records don't artificially beat full matches
    const rawSimilarity = distanceToSimilarity(distance);
    const coverageAdjustedSimilarity = Number(
      (rawSimilarity * (0.9 + 0.1 * coverageRatio)).toFixed(6),
    );
    const fitScore = similarityToFitScore(coverageAdjustedSimilarity);

    const explanation = buildPreferenceExplanation(
      candidate,
      contributions,
      missingKeys,
      dimMap,
      activePrefs.length,
      request.contextBlend
        ? { name: request.contextBlend.name, strength: request.contextBlend.strength }
        : null,
    );

    scored.push({
      rank: 0,
      content: candidate,
      fitScore,
      similarity: coverageAdjustedSimilarity,
      distance: Number(distance.toFixed(4)),
      explanation,
    });
  }

  scored.sort(deterministicResultSort);
  const top = scored.slice(0, limit).map((item, idx) => ({ ...item, rank: idx + 1 }));

  if (insufficientDataCount > 0) {
    notices.push(
      `${insufficientDataCount} title(s) were omitted because they lacked verified scores on enough active dimensions.`,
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
      activeDimensionCount: dims.length,
      matchedReferences: [],
      unmatchedReferenceIds: unmatchedRefIds,
      totalEligible: 0,
      insufficientDataCount: 0,
      results: [],
      notices: ['Select at least one verified film from the catalogue to discover related titles.'],
    };
  }

  const excludeSet = new Set<string>([...(request.excludeIds ?? []), ...matchedRefs.map((r) => r.id)]);

  // Compute reference centroid and per-dimension agreement (lower variance across refs => stronger shared signal)
  const centroidTargets: Record<string, number> = {};
  const centroidWeights: Record<string, number> = {};
  let agreementSum = 0;
  let agreementCount = 0;

  for (const dim of dims) {
    const vals = matchedRefs
      .map((r) => r.scores[dim.key])
      .filter((v): v is number => isValidScore(v));
    if (vals.length === 0) continue;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const variance = vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / vals.length;
    const std = Math.sqrt(variance);
    // Agreement in [0.25, 1.0]: dimensions where all references agree get weight ~1.0; conflicting ones drop toward 0.25
    const agreement = Math.max(0.25, 1 - std / 4);
    centroidTargets[dim.key] = Number(mean.toFixed(3));
    centroidWeights[dim.key] = Number(agreement.toFixed(3));
    agreementSum += agreement;
    agreementCount++;
  }
  const overallRefAgreement = agreementCount > 0 ? agreementSum / agreementCount : 1;

  const scored: RecommendationItem[] = [];
  let insufficientDataCount = 0;

  for (const candidate of byId.values()) {
    if (excludeSet.has(candidate.id)) continue;

    // Pairwise similarity to every reference film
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

    if (refContribs.length === 0) {
      insufficientDataCount++;
      continue;
    }

    // Build dimension-level contributions against the reference centroid for crisp explainability
    const contributions: DimensionContribution[] = [];
    const missingKeys: string[] = [];
    let centroidSqSum = 0;
    let centroidWeightSum = 0;

    for (const dim of dims) {
      const target = centroidTargets[dim.key];
      const w = centroidWeights[dim.key] ?? 1;
      const val = candidate.scores[dim.key];
      if (target === undefined) continue;
      if (!isValidScore(val)) {
        missingKeys.push(dim.key);
        continue;
      }
      const delta = val - target;
      const absDelta = Math.abs(delta);
      centroidSqSum += w * delta * delta;
      centroidWeightSum += w;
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

    if (contributions.length < minShared || centroidWeightSum <= 0) {
      insufficientDataCount++;
      continue;
    }

    const centroidDistance = Math.sqrt(centroidSqSum / centroidWeightSum);
    const centroidSim = distanceToSimilarity(centroidDistance);

    let aggregateSim: number;
    let effectiveDistance: number;

    if (strategy === 'centroid') {
      aggregateSim = centroidSim;
      effectiveDistance = centroidDistance;
    } else if (strategy === 'max-similarity') {
      aggregateSim = Math.max(...refContribs.map((r) => r.similarity));
      effectiveDistance = DIMENSION_SCALE_SPAN * (1 - aggregateSim);
    } else {
      // Default: mean-similarity across all matched references (penalizing missing comparisons honestly)
      const sumSim = refContribs.reduce((acc, r) => acc + r.similarity, 0);
      aggregateSim = Number((sumSim / matchedRefs.length).toFixed(6));
      effectiveDistance = DIMENSION_SCALE_SPAN * (1 - aggregateSim);
    }

    refContribs.sort((a, b) => b.similarity - a.similarity || a.referenceTitle.localeCompare(b.referenceTitle));

    const sortedByCloseness = [...contributions].sort(
      (a, b) => a.absDelta - b.absDelta || b.weight - a.weight || a.key.localeCompare(b.key),
    );
    const matchedDims = sortedByCloseness.filter((c) => c.absDelta <= 1.5).slice(0, 4);
    const topMatched = matchedDims.length > 0 ? matchedDims : sortedByCloseness.slice(0, 2);

    const differing = [...contributions]
      .filter((c) => c.absDelta > 1.5)
      .sort((a, b) => b.absDelta - a.absDelta || a.key.localeCompare(b.key))
      .slice(0, 3);

    const coverageRatio = contributions.length / Object.keys(centroidTargets).length;
    const { confidence, reason } = deriveConfidence(
      coverageRatio,
      contributions.length,
      candidate.provenance.synthetic,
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
        requested: Object.keys(centroidTargets).length,
        ratio: Number(coverageRatio.toFixed(3)),
      },
      provenanceNote: candidate.provenance.synthetic
        ? 'Synthetic fixture data — for testing only.'
        : `Source: ${candidate.provenance.provider} (${candidate.provenance.datasetVersion}). Computed over verified 12-dimension profiles (${strategy}).`,
    };

    scored.push({
      rank: 0,
      content: candidate,
      fitScore: similarityToFitScore(aggregateSim),
      similarity: Number(aggregateSim.toFixed(6)),
      distance: Number(effectiveDistance.toFixed(4)),
      explanation,
    });
  }

  scored.sort(deterministicResultSort);
  const top = scored.slice(0, limit).map((item, idx) => ({ ...item, rank: idx + 1 }));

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
    activeDimensionCount: dims.length,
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
