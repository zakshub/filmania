import { describe, expect, it } from 'vitest';
import {
  computeCohensKappa,
  ndcgAtK,
  runFullEvaluation,
  scoreHumanJudgements,
} from '../eval/run-evaluation.js';

describe('FILMANIA Recommendation Evaluation Harness', () => {
  it('runs deterministically with 100% factually grounded explanations and outperforms genre-only baseline on nuanced intents', () => {
    const report = runFullEvaluation([]);

    expect(report.catalogSize).toBe(48);
    expect(report.modeA.intentCount).toBe(12);
    expect(report.modeA.filmania12D.ndcgAt5).toBeGreaterThan(report.modeA.genreOnlyBaseline.ndcgAt5);
    expect(report.modeA.filmania12D.precisionAt5).toBeGreaterThan(
      report.modeA.genreOnlyBaseline.precisionAt5,
    );

    // Every explanation claim must strictly reflect actual candidate scores (zero hallucinations)
    expect(report.explanationAudit.auditedRecommendations).toBeGreaterThan(100);
    expect(report.explanationAudit.numericMismatchCount).toBe(0);
    expect(report.explanationAudit.missingDimensionLeakCount).toBe(0);
    expect(report.explanationAudit.ungroundedPreferenceClaimCount).toBe(0);
    expect(report.explanationAudit.ungroundedReferenceClaimCount).toBe(0);
    expect(report.explanationAudit.groundedClaimRate).toBe(1);

    // Contradictory preferences must NEVER yield High confidence and must always disclose tensions
    for (const c of report.contradictoryPreferences) {
      expect(c.top5HighConfidenceCount).toBe(0);
      expect(c.differingDisclosureRate).toBe(1);
    }

    // Missing-data guard must increasingly omit insufficient titles as mask rate rises
    const m0 = report.missingDataDegradation[0]!;
    const m50 = report.missingDataDegradation[2]!;
    const m75 = report.missingDataDegradation[3]!;
    expect(m0.totalInsufficientDataOmissions).toBe(0);
    expect(m50.totalInsufficientDataOmissions).toBeGreaterThan(0);
    expect(m75.totalInsufficientDataOmissions).toBeGreaterThan(m50.totalInsufficientDataOmissions);

    // Human evaluation must explicitly report PENDING when 0 human judgements are supplied
    expect(report.humanEvaluation.status).toBe('PENDING_HUMAN_COLLECTION');
    expect(report.humanEvaluation.entryCount).toBe(0);
  });

  it('scores human judgements and computes Cohen kappa accurately when real rater data is provided', () => {
    expect(ndcgAtK([3, 2, 1], [3, 2, 1], 3)).toBeCloseTo(1, 5);
    expect(computeCohensKappa([[1, 1], [1, 1], [0, 0], [0, 0]])).toBe(1);
    expect(computeCohensKappa([[1, 0], [0, 1], [1, 0], [0, 1]])).toBeLessThan(0);

    const scored = scoreHumanJudgements([
      {
        queryId: 'q1',
        mode: 'preferences',
        system: 'filmania-12d',
        raterId: 'r1',
        contentId: 'c1',
        rank: 1,
        relevance: 3,
        wouldWatch: true,
      },
      {
        queryId: 'q1',
        mode: 'preferences',
        system: 'filmania-12d',
        raterId: 'r2',
        contentId: 'c1',
        rank: 1,
        relevance: 2,
        wouldWatch: true,
      },
      {
        queryId: 'q1',
        mode: 'preferences',
        system: 'genre-baseline',
        raterId: 'r1',
        contentId: 'c2',
        rank: 1,
        relevance: 0,
        wouldWatch: false,
      },
      {
        queryId: 'q1',
        mode: 'preferences',
        system: 'genre-baseline',
        raterId: 'r2',
        contentId: 'c2',
        rank: 1,
        relevance: 1,
        wouldWatch: false,
      },
    ]);

    expect(scored.status).toBe('SCORED');
    expect(scored.uniqueRaters).toBe(2);
    expect(scored.filmaniaAcceptanceRate).toBe(1);
    expect(scored.baselineAcceptanceRate).toBe(0);
    expect(scored.interRaterCohensKappa).toBe(1);
  });
});
