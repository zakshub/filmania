import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computePairwiseSimilarity,
  recommendByPreferences,
  recommendFromReferences,
} from '../src/recommend.js';
import type { AggregationStrategy, RecommendationItem } from '../src/types.js';
import {
  BENCHMARK_CATALOG,
  CONTRADICTORY_SCENARIOS,
  MODE_A_BENCHMARK_INTENTS,
  MODE_B_BENCHMARK_SCENARIOS,
  MODE_B_STRATEGIES,
  type BenchmarkFilm,
  type ModeABenchmarkIntent,
  type ModeBBenchmarkScenario,
} from './benchmark-dataset.js';

export interface RankingMetrics {
  readonly precisionAt5: number;
  readonly ndcgAt5: number;
  readonly mrr: number;
  readonly meanCoverageRatio: number;
  readonly meanFitScore: number;
}

export interface ModeAEvalSummary {
  readonly intentCount: number;
  readonly filmania12D: RankingMetrics;
  readonly genreOnlyBaseline: Omit<RankingMetrics, 'meanCoverageRatio' | 'meanFitScore'>;
  readonly deltaNdcgAt5: number;
  readonly deltaPrecisionAt5: number;
  readonly deltaMrr: number;
  readonly perIntent: readonly {
    readonly id: string;
    readonly label: string;
    readonly filmaniaNdcg5: number;
    readonly genreNdcg5: number;
    readonly filmaniaP5: number;
    readonly genreP5: number;
    readonly top1Title: string;
    readonly top1FitScore: number;
  }[];
}

export interface StrategyEvalMetrics {
  readonly strategy: AggregationStrategy;
  readonly allNdcgAt5: number;
  readonly allPrecisionAt5: number;
  readonly cohesiveNdcgAt5: number;
  readonly eclecticNdcgAt5: number;
  readonly eclecticBothRefArchetypesHitRate: number;
  readonly meanIntraListDiversity: number;
}

export interface ModeBEvalSummary {
  readonly scenarioCount: number;
  readonly strategies: readonly StrategyEvalMetrics[];
  readonly genreOnlyBaseline: {
    readonly allNdcgAt5: number;
    readonly allPrecisionAt5: number;
    readonly cohesiveNdcgAt5: number;
    readonly eclecticNdcgAt5: number;
  };
}

export interface MissingDataPoint {
  readonly maskRate: number;
  readonly ndcgAt5: number;
  readonly precisionAt5: number;
  readonly top5OverlapWithFull: number;
  readonly totalInsufficientDataOmissions: number;
  readonly confidenceBreakdown: { readonly high: number; readonly medium: number; readonly low: number };
}

export interface ContradictoryStressResult {
  readonly id: string;
  readonly label: string;
  readonly top1FitScore: number;
  readonly top1Confidence: string;
  readonly top5HighConfidenceCount: number;
  readonly differingDisclosureRate: number;
  readonly tensionNoticeEmitted: boolean;
}

export interface ConfidenceCalibrationBin {
  readonly level: 'high' | 'medium' | 'low';
  readonly count: number;
  readonly meanCoverageRatio: number;
  readonly meanFitScore: number;
  readonly relevantRate: number;
}

export interface ExplanationAuditResult {
  readonly auditedRecommendations: number;
  readonly checkedNumericClaims: number;
  readonly numericMismatchCount: number;
  readonly missingDimensionLeakCount: number;
  readonly ungroundedPreferenceClaimCount: number;
  readonly ungroundedReferenceClaimCount: number;
  readonly groundedClaimRate: number;
}

export interface HumanJudgementEntry {
  readonly queryId: string;
  readonly mode: 'preferences' | 'references';
  readonly system: 'filmania-12d' | 'genre-baseline';
  readonly raterId: string;
  readonly contentId: string;
  readonly rank: number;
  readonly relevance: 0 | 1 | 2 | 3;
  readonly wouldWatch: boolean;
  readonly explanationAccuracy?: number; // 1..5
}

export interface HumanEvaluationReport {
  readonly status: 'PENDING_HUMAN_COLLECTION' | 'SCORED';
  readonly entryCount: number;
  readonly uniqueRaters: number;
  readonly uniqueQueries: number;
  readonly filmaniaAcceptanceRate: number | null;
  readonly baselineAcceptanceRate: number | null;
  readonly filmaniaNdcgAt10: number | null;
  readonly baselineNdcgAt10: number | null;
  readonly interRaterCohensKappa: number | null;
}

export interface FullEvaluationReport {
  readonly generatedAt: string;
  readonly engineVersion: string;
  readonly datasetVersion: string;
  readonly catalogSize: number;
  readonly syntheticBenchmarkWarning: string;
  readonly modeA: ModeAEvalSummary;
  readonly modeB: ModeBEvalSummary;
  readonly missingDataDegradation: readonly MissingDataPoint[];
  readonly contradictoryPreferences: readonly ContradictoryStressResult[];
  readonly confidenceCalibration: readonly ConfidenceCalibrationBin[];
  readonly explanationAudit: ExplanationAuditResult;
  readonly humanEvaluation: HumanEvaluationReport;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function dcgAtK(relevances: readonly number[], k: number): number {
  let sum = 0;
  const limit = Math.min(k, relevances.length);
  for (let i = 0; i < limit; i++) {
    const rel = relevances[i] ?? 0;
    sum += (Math.pow(2, rel) - 1) / Math.log2(i + 2);
  }
  return sum;
}

export function ndcgAtK(rankedRelevances: readonly number[], idealRelevances: readonly number[], k: number): number {
  const ideal = [...idealRelevances].sort((a, b) => b - a);
  const idcg = dcgAtK(ideal, k);
  if (idcg <= 0) return 0;
  return dcgAtK(rankedRelevances, k) / idcg;
}

export function precisionAtK(rankedRelevances: readonly number[], k: number, threshold = 2): number {
  const slice = rankedRelevances.slice(0, k);
  if (slice.length === 0) return 0;
  return slice.filter((r) => r >= threshold).length / k;
}

export function mrr(rankedRelevances: readonly number[], threshold = 2): number {
  const idx = rankedRelevances.findIndex((r) => r >= threshold);
  return idx === -1 ? 0 : 1 / (idx + 1);
}

/** Deterministic PRNG (Mulberry32) so missing-data ablations are 100% reproducible. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function jaccard(a: readonly string[], b: readonly string[]): number {
  const setA = new Set(a);
  const setB = new Set(b);
  let inter = 0;
  for (const x of setA) {
    if (setB.has(x)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function rankGenreBaselineModeA(
  catalog: readonly BenchmarkFilm[],
  intent: ModeABenchmarkIntent,
  limit = 5,
): readonly BenchmarkFilm[] {
  const excluded = new Set(intent.excludedGenres ?? []);
  return [...catalog]
    .map((film) => {
      const base = jaccard(film.genres, intent.targetGenres);
      const hasExcluded = film.genres.some((g) => excluded.has(g));
      const score = hasExcluded ? base - 0.5 : base;
      return { film, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const yearDiff = (b.film.releaseYear ?? 0) - (a.film.releaseYear ?? 0);
      if (yearDiff !== 0) return yearDiff;
      return a.film.canonicalTitle.localeCompare(b.film.canonicalTitle);
    })
    .slice(0, limit)
    .map((x) => x.film);
}

function rankGenreBaselineModeB(
  catalog: readonly BenchmarkFilm[],
  scenario: ModeBBenchmarkScenario,
  limit = 5,
): readonly BenchmarkFilm[] {
  const refSet = new Set(scenario.referenceIds);
  const refs = catalog.filter((f) => refSet.has(f.id));
  return catalog
    .filter((f) => !refSet.has(f.id))
    .map((film) => {
      const sim = mean(refs.map((r) => jaccard(film.genres, r.genres)));
      return { film, sim };
    })
    .sort((a, b) => {
      if (b.sim !== a.sim) return b.sim - a.sim;
      return a.film.canonicalTitle.localeCompare(b.film.canonicalTitle);
    })
    .slice(0, limit)
    .map((x) => x.film);
}

function maskCatalogScores(catalog: readonly BenchmarkFilm[], maskRate: number, seed: number): readonly BenchmarkFilm[] {
  if (maskRate <= 0) return catalog;
  const rng = mulberry32(seed);
  return catalog.map((film) => {
    const maskedScores: Record<string, number | null> = {};
    for (const [k, v] of Object.entries(film.scores)) {
      maskedScores[k] = rng() < maskRate ? null : v;
    }
    return { ...film, scores: maskedScores };
  });
}

export function computeCohensKappa(pairs: readonly [number, number][]): number | null {
  if (pairs.length === 0) return null;
  const n = pairs.length;
  let agree = 0;
  const countA = new Map<number, number>();
  const countB = new Map<number, number>();
  for (const [a, b] of pairs) {
    if (a === b) agree++;
    countA.set(a, (countA.get(a) ?? 0) + 1);
    countB.set(b, (countB.get(b) ?? 0) + 1);
  }
  const p0 = agree / n;
  const labels = new Set([...countA.keys(), ...countB.keys()]);
  let pe = 0;
  for (const label of labels) {
    pe += ((countA.get(label) ?? 0) / n) * ((countB.get(label) ?? 0) / n);
  }
  if (pe >= 1) return 1;
  return round4((p0 - pe) / (1 - pe));
}

export function scoreHumanJudgements(entries: readonly HumanJudgementEntry[]): HumanEvaluationReport {
  if (entries.length === 0) {
    return {
      status: 'PENDING_HUMAN_COLLECTION',
      entryCount: 0,
      uniqueRaters: 0,
      uniqueQueries: 0,
      filmaniaAcceptanceRate: null,
      baselineAcceptanceRate: null,
      filmaniaNdcgAt10: null,
      baselineNdcgAt10: null,
      interRaterCohensKappa: null,
    };
  }

  const raters = new Set(entries.map((e) => e.raterId));
  const queries = new Set(entries.map((e) => e.queryId));
  const filmaniaEntries = entries.filter((e) => e.system === 'filmania-12d');
  const baselineEntries = entries.filter((e) => e.system === 'genre-baseline');

  const acceptance = (list: readonly HumanJudgementEntry[]): number | null =>
    list.length === 0 ? null : round4(list.filter((e) => e.wouldWatch).length / list.length);

  const groupNdcg10 = (list: readonly HumanJudgementEntry[]): number | null => {
    const byQueryRater = new Map<string, HumanJudgementEntry[]>();
    for (const e of list) {
      const k = `${e.queryId}::${e.raterId}`;
      const arr = byQueryRater.get(k) ?? [];
      arr.push(e);
      byQueryRater.set(k, arr);
    }
    const scores: number[] = [];
    for (const group of byQueryRater.values()) {
      const sorted = [...group].sort((a, b) => a.rank - b.rank);
      const rels = sorted.map((x) => x.relevance);
      scores.push(ndcgAtK(rels, rels, 10));
    }
    return scores.length === 0 ? null : round4(mean(scores));
  };

  // Pair up judgements on identical (queryId, system, contentId) from different raters
  const byItem = new Map<string, HumanJudgementEntry[]>();
  for (const e of entries) {
    const k = `${e.queryId}::${e.system}::${e.contentId}`;
    const arr = byItem.get(k) ?? [];
    arr.push(e);
    byItem.set(k, arr);
  }
  const pairedRatings: [number, number][] = [];
  for (const group of byItem.values()) {
    if (group.length >= 2) {
      const binaryA = group[0]!.relevance >= 2 ? 1 : 0;
      const binaryB = group[1]!.relevance >= 2 ? 1 : 0;
      pairedRatings.push([binaryA, binaryB]);
    }
  }

  return {
    status: 'SCORED',
    entryCount: entries.length,
    uniqueRaters: raters.size,
    uniqueQueries: queries.size,
    filmaniaAcceptanceRate: acceptance(filmaniaEntries),
    baselineAcceptanceRate: acceptance(baselineEntries),
    filmaniaNdcgAt10: groupNdcg10(filmaniaEntries),
    baselineNdcgAt10: groupNdcg10(baselineEntries),
    interRaterCohensKappa: computeCohensKappa(pairedRatings),
  };
}

export function runFullEvaluation(humanEntries: readonly HumanJudgementEntry[] = []): FullEvaluationReport {
  const filmById = new Map(BENCHMARK_CATALOG.map((f) => [f.id, f]));

  // 1. Mode A — Preference-based discovery vs Genre-Only Baseline
  const modeAPerIntent: {
    id: string;
    label: string;
    filmaniaNdcg5: number;
    genreNdcg5: number;
    filmaniaP5: number;
    genreP5: number;
    top1Title: string;
    top1FitScore: number;
  }[] = [];

  const fP5s: number[] = [];
  const fNdcgs: number[] = [];
  const fMrrs: number[] = [];
  const fCovs: number[] = [];
  const fFits: number[] = [];
  const gP5s: number[] = [];
  const gNdcgs: number[] = [];
  const gMrrs: number[] = [];

  // Track recommendations for confidence calibration & explanation factual-grounding audit
  const calibrationRecords: {
    level: 'high' | 'medium' | 'low';
    coverage: number;
    fitScore: number;
    relevant: boolean;
  }[] = [];

  let auditedRecommendations = 0;
  let checkedNumericClaims = 0;
  let numericMismatchCount = 0;
  let missingDimensionLeakCount = 0;
  let ungroundedPreferenceClaimCount = 0;
  let ungroundedReferenceClaimCount = 0;

  const auditExplanation = (
    item: RecommendationItem,
    activeKeys?: ReadonlySet<string>,
    refIds?: ReadonlySet<string>,
  ) => {
    auditedRecommendations++;
    const scores = item.content.scores;
    const claimedDims = [...item.explanation.matchedDimensions, ...item.explanation.differingDimensions];
    for (const c of claimedDims) {
      checkedNumericClaims++;
      const actual = scores[c.key];
      if (actual === null || actual === undefined) {
        missingDimensionLeakCount++;
      } else if (Math.abs(actual - c.candidateValue) > 0.015) {
        numericMismatchCount++;
      }
      if (activeKeys && !activeKeys.has(c.key)) {
        ungroundedPreferenceClaimCount++;
      }
    }
    if (refIds) {
      for (const rc of item.explanation.referenceContributions) {
        checkedNumericClaims++;
        if (!refIds.has(rc.referenceId)) {
          ungroundedReferenceClaimCount++;
        }
      }
    }
  };

  for (const intent of MODE_A_BENCHMARK_INTENTS) {
    const idealRels = BENCHMARK_CATALOG.map((f) => intent.archetypeRelevance[f.archetype] ?? 0);
    const res = recommendByPreferences(
      BENCHMARK_CATALOG,
      { domain: 'film', preferences: intent.preferences, limit: 5 },
      'filmania-eval-benchmark-v1.0.0',
    );
    const genreTop = rankGenreBaselineModeA(BENCHMARK_CATALOG, intent, 5);

    const activeKeys = new Set(intent.preferences.filter((p) => p.enabled).map((p) => p.key));
    const fRels = res.results.map((r) => {
      const film = filmById.get(r.content.id)!;
      const rel = intent.archetypeRelevance[film.archetype] ?? 0;
      calibrationRecords.push({
        level: r.explanation.confidence,
        coverage: r.explanation.coverage.ratio,
        fitScore: r.fitScore,
        relevant: rel >= 2,
      });
      auditExplanation(r, activeKeys);
      return rel;
    });
    const gRels = genreTop.map((f) => intent.archetypeRelevance[f.archetype] ?? 0);

    const fP5 = precisionAtK(fRels, 5);
    const fNdcg = ndcgAtK(fRels, idealRels, 5);
    const fMrr = mrr(fRels);
    const gP5 = precisionAtK(gRels, 5);
    const gNdcg = ndcgAtK(gRels, idealRels, 5);
    const gMrr = mrr(gRels);

    fP5s.push(fP5);
    fNdcgs.push(fNdcg);
    fMrrs.push(fMrr);
    fCovs.push(mean(res.results.map((r) => r.explanation.coverage.ratio)));
    fFits.push(mean(res.results.map((r) => r.fitScore)));
    gP5s.push(gP5);
    gNdcgs.push(gNdcg);
    gMrrs.push(gMrr);

    modeAPerIntent.push({
      id: intent.id,
      label: intent.label,
      filmaniaNdcg5: round4(fNdcg),
      genreNdcg5: round4(gNdcg),
      filmaniaP5: round4(fP5),
      genreP5: round4(gP5),
      top1Title: res.results[0]?.content.displayTitle ?? '—',
      top1FitScore: res.results[0]?.fitScore ?? 0,
    });
  }

  const modeA: ModeAEvalSummary = {
    intentCount: MODE_A_BENCHMARK_INTENTS.length,
    filmania12D: {
      precisionAt5: round4(mean(fP5s)),
      ndcgAt5: round4(mean(fNdcgs)),
      mrr: round4(mean(fMrrs)),
      meanCoverageRatio: round4(mean(fCovs)),
      meanFitScore: round4(mean(fFits)),
    },
    genreOnlyBaseline: {
      precisionAt5: round4(mean(gP5s)),
      ndcgAt5: round4(mean(gNdcgs)),
      mrr: round4(mean(gMrrs)),
    },
    deltaNdcgAt5: round4(mean(fNdcgs) - mean(gNdcgs)),
    deltaPrecisionAt5: round4(mean(fP5s) - mean(gP5s)),
    deltaMrr: round4(mean(fMrrs) - mean(gMrrs)),
    perIntent: modeAPerIntent,
  };

  // 2. Mode B — Reference-film strategies vs Genre-Only Baseline
  const strategyMetrics: StrategyEvalMetrics[] = [];
  for (const strategy of MODE_B_STRATEGIES) {
    const allNdcgs: number[] = [];
    const allP5s: number[] = [];
    const cohesiveNdcgs: number[] = [];
    const eclecticNdcgs: number[] = [];
    const bothHits: number[] = [];
    const diversities: number[] = [];

    for (const scenario of MODE_B_BENCHMARK_SCENARIOS) {
      const refSet = new Set(scenario.referenceIds);
      const eligible = BENCHMARK_CATALOG.filter((f) => !refSet.has(f.id));
      const idealRels = eligible.map((f) => scenario.archetypeRelevance[f.archetype] ?? 0);

      const res = recommendFromReferences(
        BENCHMARK_CATALOG,
        { domain: 'film', referenceIds: scenario.referenceIds, strategy, limit: 5 },
        'filmania-eval-benchmark-v1.0.0',
      );

      const rels = res.results.map((r) => {
        if (strategy === 'mean-similarity') {
          auditExplanation(r, undefined, refSet);
        }
        const film = filmById.get(r.content.id)!;
        return scenario.archetypeRelevance[film.archetype] ?? 0;
      });
      const n5 = ndcgAtK(rels, idealRels, 5);
      const p5 = precisionAtK(rels, 5);
      allNdcgs.push(n5);
      allP5s.push(p5);
      if (scenario.kind === 'cohesive') {
        cohesiveNdcgs.push(n5);
      } else {
        eclecticNdcgs.push(n5);
        const refArchetypes = new Set(scenario.referenceIds.map((id) => filmById.get(id)!.archetype));
        const returnedArchetypes = new Set(res.results.map((r) => filmById.get(r.content.id)!.archetype));
        const hitAll = [...refArchetypes].every((arch) => returnedArchetypes.has(arch));
        bothHits.push(hitAll ? 1 : 0);
      }

      // Compute intra-list diversity = 1 - mean pairwise similarity across top-5
      const pairSims: number[] = [];
      for (let i = 0; i < res.results.length; i++) {
        for (let j = i + 1; j < res.results.length; j++) {
          const p = computePairwiseSimilarity(res.results[i]!.content, res.results[j]!.content);
          if (p) pairSims.push(p.similarity);
        }
      }
      diversities.push(pairSims.length > 0 ? 1 - mean(pairSims) : 0);
    }

    strategyMetrics.push({
      strategy,
      allNdcgAt5: round4(mean(allNdcgs)),
      allPrecisionAt5: round4(mean(allP5s)),
      cohesiveNdcgAt5: round4(mean(cohesiveNdcgs)),
      eclecticNdcgAt5: round4(mean(eclecticNdcgs)),
      eclecticBothRefArchetypesHitRate: round4(mean(bothHits)),
      meanIntraListDiversity: round4(mean(diversities)),
    });
  }

  const gbAllN: number[] = [];
  const gbAllP: number[] = [];
  const gbCohN: number[] = [];
  const gbEclN: number[] = [];
  for (const scenario of MODE_B_BENCHMARK_SCENARIOS) {
    const refSet = new Set(scenario.referenceIds);
    const eligible = BENCHMARK_CATALOG.filter((f) => !refSet.has(f.id));
    const idealRels = eligible.map((f) => scenario.archetypeRelevance[f.archetype] ?? 0);
    const gTop = rankGenreBaselineModeB(BENCHMARK_CATALOG, scenario, 5);
    const gRels = gTop.map((f) => scenario.archetypeRelevance[f.archetype] ?? 0);
    const n5 = ndcgAtK(gRels, idealRels, 5);
    gbAllN.push(n5);
    gbAllP.push(precisionAtK(gRels, 5));
    if (scenario.kind === 'cohesive') gbCohN.push(n5);
    else gbEclN.push(n5);
  }

  const modeB: ModeBEvalSummary = {
    scenarioCount: MODE_B_BENCHMARK_SCENARIOS.length,
    strategies: strategyMetrics,
    genreOnlyBaseline: {
      allNdcgAt5: round4(mean(gbAllN)),
      allPrecisionAt5: round4(mean(gbAllP)),
      cohesiveNdcgAt5: round4(mean(gbCohN)),
      eclecticNdcgAt5: round4(mean(gbEclN)),
    },
  };

  // 3. Missing-Data Degradation Curve (0%, 25%, 50%, 75%)
  const baselineTop5ByIntent = new Map<string, Set<string>>();
  for (const intent of MODE_A_BENCHMARK_INTENTS) {
    const res = recommendByPreferences(BENCHMARK_CATALOG, { domain: 'film', preferences: intent.preferences, limit: 5 });
    baselineTop5ByIntent.set(intent.id, new Set(res.results.map((r) => r.content.id)));
  }

  const missingDataDegradation: MissingDataPoint[] = [];
  for (const maskRate of [0, 0.25, 0.5, 0.75]) {
    const maskedCatalog = maskCatalogScores(BENCHMARK_CATALOG, maskRate, 20261208 + Math.round(maskRate * 100));
    const ndcgs: number[] = [];
    const p5s: number[] = [];
    const overlaps: number[] = [];
    let omissions = 0;
    const conf = { high: 0, medium: 0, low: 0 };

    for (const intent of MODE_A_BENCHMARK_INTENTS) {
      const idealRels = BENCHMARK_CATALOG.map((f) => intent.archetypeRelevance[f.archetype] ?? 0);
      const res = recommendByPreferences(maskedCatalog, {
        domain: 'film',
        preferences: intent.preferences,
        limit: 5,
      });
      omissions += res.insufficientDataCount;
      const baseSet = baselineTop5ByIntent.get(intent.id)!;
      const rels = res.results.map((r) => {
        conf[r.explanation.confidence]++;
        if (maskRate > 0) {
          // Audit zero leakage of masked dimensions into explanations
          auditExplanation(r);
          const film = filmById.get(r.content.id)!;
          calibrationRecords.push({
            level: r.explanation.confidence,
            coverage: r.explanation.coverage.ratio,
            fitScore: r.fitScore,
            relevant: (intent.archetypeRelevance[film.archetype] ?? 0) >= 2,
          });
        }
        return intent.archetypeRelevance[filmById.get(r.content.id)!.archetype] ?? 0;
      });
      const hitCount = res.results.filter((r) => baseSet.has(r.content.id)).length;
      overlaps.push(hitCount / 5);
      ndcgs.push(ndcgAtK(rels, idealRels, 5));
      p5s.push(precisionAtK(rels, 5));
    }

    missingDataDegradation.push({
      maskRate,
      ndcgAt5: round4(mean(ndcgs)),
      precisionAt5: round4(mean(p5s)),
      top5OverlapWithFull: round4(mean(overlaps)),
      totalInsufficientDataOmissions: omissions,
      confidenceBreakdown: conf,
    });
  }

  // 4. Contradictory Preferences Stress Test
  const contradictoryPreferences: ContradictoryStressResult[] = CONTRADICTORY_SCENARIOS.map((sc) => {
    const res = recommendByPreferences(BENCHMARK_CATALOG, {
      domain: 'film',
      preferences: sc.preferences,
      limit: 5,
    });
    const top5 = res.results;
    for (const r of top5) {
      calibrationRecords.push({
        level: r.explanation.confidence,
        coverage: r.explanation.coverage.ratio,
        fitScore: r.fitScore,
        relevant: false,
      });
      auditExplanation(r);
    }
    const disclosed = top5.filter((r) => r.explanation.differingDimensions.length > 0).length;
    const highConf = top5.filter((r) => r.explanation.confidence === 'high').length;
    const tensionNotice = res.notices.some((n) => n.toLowerCase().includes('compromise'));
    return {
      id: sc.id,
      label: sc.label,
      top1FitScore: top5[0]?.fitScore ?? 0,
      top1Confidence: top5[0]?.explanation.confidence ?? 'none',
      top5HighConfidenceCount: highConf,
      differingDisclosureRate: top5.length > 0 ? round4(disclosed / top5.length) : 0,
      tensionNoticeEmitted: tensionNotice,
    };
  });

  // 5. Confidence Calibration Summary across all evaluated recommendations
  const confidenceCalibration: ConfidenceCalibrationBin[] = (['high', 'medium', 'low'] as const).map((level) => {
    const bin = calibrationRecords.filter((r) => r.level === level);
    return {
      level,
      count: bin.length,
      meanCoverageRatio: round4(mean(bin.map((b) => b.coverage))),
      meanFitScore: round4(mean(bin.map((b) => b.fitScore))),
      relevantRate: round4(mean(bin.map((b) => (b.relevant ? 1 : 0)))),
    };
  });

  // 6. Explanation Grounding Audit
  const totalViolations =
    numericMismatchCount +
    missingDimensionLeakCount +
    ungroundedPreferenceClaimCount +
    ungroundedReferenceClaimCount;
  const explanationAudit: ExplanationAuditResult = {
    auditedRecommendations,
    checkedNumericClaims,
    numericMismatchCount,
    missingDimensionLeakCount,
    ungroundedPreferenceClaimCount,
    ungroundedReferenceClaimCount,
    groundedClaimRate:
      checkedNumericClaims > 0 ? round4((checkedNumericClaims - totalViolations) / checkedNumericClaims) : 1,
  };

  // 7. Human Evaluation Scorer (explicitly PENDING when 0 entries supplied)
  const humanEvaluation = scoreHumanJudgements(humanEntries);

  return {
    generatedAt: new Date().toISOString(),
    engineVersion: 'filmania-v1.0.0',
    datasetVersion: 'filmania-eval-benchmark-v1.0.0',
    catalogSize: BENCHMARK_CATALOG.length,
    syntheticBenchmarkWarning:
      'Automated offline metrics below use the synthetic 48-film FILMANIA benchmark dataset for deterministic regression and algorithmic comparison. They do NOT substitute for blinded human relevance judgements or real user observation.',
    modeA,
    modeB,
    missingDataDegradation,
    contradictoryPreferences,
    confidenceCalibration,
    explanationAudit,
    humanEvaluation,
  };
}

function loadOptionalHumanJudgements(): readonly HumanJudgementEntry[] {
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const candidatePath = path.join(dir, 'human-judgements.json');
  if (!fs.existsSync(candidatePath)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(candidatePath, 'utf8')) as {
      judgements?: HumanJudgementEntry[];
    };
    return Array.isArray(raw.judgements) ? raw.judgements : [];
  } catch {
    return [];
  }
}

function signed4(n: number): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(4)}`;
}

function printMarkdownReport(report: FullEvaluationReport): void {
  console.log('# FILMANIA Automated Recommendation Evaluation Run');
  console.log(`Generated: ${report.generatedAt} | Engine: ${report.engineVersion} | Dataset: ${report.datasetVersion} (N=${report.catalogSize})`);
  console.log(`NOTE: ${report.syntheticBenchmarkWarning}\n`);

  console.log('## 1. Mode A — Preference Discovery vs. Conventional Genre Baseline (12 Intents)');
  console.log('| System | Precision@5 | NDCG@5 | MRR | Mean Coverage | Mean Fit |');
  console.log('| --- | ---: | ---: | ---: | ---: | ---: |');
  console.log(
    `| FILMANIA 12D Engine | ${report.modeA.filmania12D.precisionAt5.toFixed(4)} | ${report.modeA.filmania12D.ndcgAt5.toFixed(4)} | ${report.modeA.filmania12D.mrr.toFixed(4)} | ${(report.modeA.filmania12D.meanCoverageRatio * 100).toFixed(1)}% | ${report.modeA.filmania12D.meanFitScore.toFixed(1)} |`,
  );
  console.log(
    `| Genre-Only Baseline | ${report.modeA.genreOnlyBaseline.precisionAt5.toFixed(4)} | ${report.modeA.genreOnlyBaseline.ndcgAt5.toFixed(4)} | ${report.modeA.genreOnlyBaseline.mrr.toFixed(4)} | N/A | N/A |`,
  );
  console.log(
    `| Delta (12D − Genre) | ${signed4(report.modeA.deltaPrecisionAt5)} | ${signed4(report.modeA.deltaNdcgAt5)} | ${signed4(report.modeA.deltaMrr)} | — | — |\n`,
  );

  console.log('### Mode A Per-Intent Breakdown');
  console.log('| Intent | 12D NDCG@5 | Genre NDCG@5 | 12D P@5 | Genre P@5 | Top-1 (12D) | Fit |');
  console.log('| --- | ---: | ---: | ---: | ---: | --- | ---: |');
  for (const row of report.modeA.perIntent) {
    console.log(
      `| ${row.id}: ${row.label.slice(0, 44)} | ${row.filmaniaNdcg5.toFixed(4)} | ${row.genreNdcg5.toFixed(4)} | ${row.filmaniaP5.toFixed(2)} | ${row.genreP5.toFixed(2)} | ${row.top1Title} | ${row.top1FitScore} |`,
    );
  }
  console.log();

  console.log(`## 2. Mode B — Reference Film Aggregation Strategies vs. Genre Baseline (${report.modeB.scenarioCount} Scenarios)`);
  console.log('| Strategy / Baseline | All NDCG@5 | All P@5 | Cohesive NDCG@5 | Eclectic NDCG@5 | Eclectic Both-Cluster Hit | Intra-List Diversity |');
  console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const s of report.modeB.strategies) {
    console.log(
      `| ${s.strategy} | ${s.allNdcgAt5.toFixed(4)} | ${s.allPrecisionAt5.toFixed(4)} | ${s.cohesiveNdcgAt5.toFixed(4)} | ${s.eclecticNdcgAt5.toFixed(4)} | ${(s.eclecticBothRefArchetypesHitRate * 100).toFixed(0)}% | ${s.meanIntraListDiversity.toFixed(4)} |`,
    );
  }
  console.log(
    `| genre-only-baseline | ${report.modeB.genreOnlyBaseline.allNdcgAt5.toFixed(4)} | ${report.modeB.genreOnlyBaseline.allPrecisionAt5.toFixed(4)} | ${report.modeB.genreOnlyBaseline.cohesiveNdcgAt5.toFixed(4)} | ${report.modeB.genreOnlyBaseline.eclecticNdcgAt5.toFixed(4)} | — | — |\n`,
  );

  console.log('## 3. Missing-Data Degradation Curve (Mode A, Fixed Seed 20261208)');
  console.log('| Mask Rate | NDCG@5 | P@5 | Top-5 Overlap vs Full | Omissions (Guard) | Confidence (H / M / L) |');
  console.log('| ---: | ---: | ---: | ---: | ---: | --- |');
  for (const pt of report.missingDataDegradation) {
    const c = pt.confidenceBreakdown;
    console.log(
      `| ${(pt.maskRate * 100).toFixed(0)}% | ${pt.ndcgAt5.toFixed(4)} | ${pt.precisionAt5.toFixed(4)} | ${(pt.top5OverlapWithFull * 100).toFixed(1)}% | ${pt.totalInsufficientDataOmissions} | ${c.high} / ${c.medium} / ${c.low} |`,
    );
  }
  console.log();

  console.log('## 4. Contradictory Preferences Stress Test');
  console.log('| Scenario | Top-1 Fit | Top-1 Confidence | High-Conf in Top-5 | Differing Disclosure | Tension Notice |');
  console.log('| --- | ---: | --- | ---: | ---: | --- |');
  for (const c of report.contradictoryPreferences) {
    console.log(
      `| ${c.id}: ${c.label.slice(0, 48)} | ${c.top1FitScore}/100 | ${c.top1Confidence} | ${c.top5HighConfidenceCount}/5 | ${(c.differingDisclosureRate * 100).toFixed(0)}% | ${c.tensionNoticeEmitted ? 'Yes' : 'No'} |`,
    );
  }
  console.log();

  console.log('## 5. Confidence Calibration Audit');
  console.log('| Confidence Level | Count | Mean Coverage | Mean Fit | Synthetic Relevant Rate |');
  console.log('| --- | ---: | ---: | ---: | ---: |');
  for (const b of report.confidenceCalibration) {
    console.log(
      `| ${b.level} | ${b.count} | ${(b.meanCoverageRatio * 100).toFixed(1)}% | ${b.meanFitScore.toFixed(1)} | ${(b.relevantRate * 100).toFixed(1)}% |`,
    );
  }
  console.log();

  console.log('## 6. Explanation Factual-Grounding Audit');
  console.log(
    `- Audited recommendations: ${report.explanationAudit.auditedRecommendations} | Checked claims: ${report.explanationAudit.checkedNumericClaims} | Grounded rate: ${(report.explanationAudit.groundedClaimRate * 100).toFixed(2)}% | Violations: numeric=${report.explanationAudit.numericMismatchCount}, missingLeak=${report.explanationAudit.missingDimensionLeakCount}, ungroundedPref=${report.explanationAudit.ungroundedPreferenceClaimCount}, ungroundedRef=${report.explanationAudit.ungroundedReferenceClaimCount}\n`,
  );

  console.log('## 7. Blinded Human Relevance Evaluation');
  console.log(
    `- Status: **${report.humanEvaluation.status}** (${report.humanEvaluation.entryCount} human judgements recorded, ${report.humanEvaluation.uniqueRaters} raters).`,
  );
}

// Run when invoked directly via CLI
const isDirect =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirect) {
  const humanEntries = loadOptionalHumanJudgements();
  const report = runFullEvaluation(humanEntries);
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printMarkdownReport(report);
  }
}
