import { describe, expect, it } from 'vitest';
import {
  FILM_DIMENSIONS,
  SERIES_DIMENSIONS,
  buildFocalGraph,
  buildResultsGraph,
  compareContentItems,
  computeDimensionHistograms,
  computeEvolvingTasteProfile,
  computePairwiseSimilarity,
  computePercentilesForContent,
  deriveLibraryState,
  distanceToSimilarity,
  recommendByPreferences,
  recommendFromReferences,
  type ContentRecord,
  type TasteEvent,
} from '../src/index.js';

function makeFilm(
  id: string,
  title: string,
  scores: Record<string, number | null>,
  domain: 'film' | 'series' = 'film',
): ContentRecord {
  return {
    id,
    kind: domain,
    domain,
    canonicalTitle: title,
    displayTitle: title,
    releaseYear: 2020,
    externalIds: {},
    scores,
    provenance: {
      provider: 'SyntheticFixtureProvider',
      datasetVersion: 'test-fixture-v1',
      synthetic: true,
    },
  };
}

const TEST_CATALOG: ContentRecord[] = [
  makeFilm('f-1', 'Synthetic Study A (Quiet Sci-Fi)', {
    scifi: 3.4,
    intellectual: 3.1,
    romance: -1.2,
    action_and_battle: -1.8,
    horror: -2.0,
    child_suitability: -1.4,
    criminal_intrigue: -1.9,
    debauchery: -2.2,
    us_minority_representation: 0.1,
    water_and_scenery_focus: 1.8,
    cult_following: 2.1,
    music_focus: -1.5,
  }),
  makeFilm('f-2', 'Synthetic Study B (Near Match Sci-Fi)', {
    scifi: 3.0,
    intellectual: 2.7,
    romance: -0.9,
    action_and_battle: -1.4,
    horror: -1.5,
    child_suitability: -1.2,
    criminal_intrigue: -1.5,
    debauchery: -2.0,
    us_minority_representation: 0.2,
    water_and_scenery_focus: 1.4,
    cult_following: 1.9,
    music_focus: -1.2,
  }),
  makeFilm('f-3', 'Synthetic Study C (Family Musical)', {
    scifi: -3.5,
    intellectual: -2.2,
    romance: 2.4,
    action_and_battle: -2.6,
    horror: -3.8,
    child_suitability: 3.7,
    criminal_intrigue: -3.5,
    debauchery: -3.6,
    us_minority_representation: 1.0,
    water_and_scenery_focus: 1.2,
    cult_following: -1.0,
    music_focus: 3.8,
  }),
  makeFilm('f-4', 'Synthetic Study D (Crime Thriller)', {
    scifi: -3.2,
    intellectual: 1.4,
    romance: -1.5,
    action_and_battle: 2.1,
    horror: 0.8,
    child_suitability: -3.1,
    criminal_intrigue: 3.6,
    debauchery: 2.2,
    us_minority_representation: 0.5,
    water_and_scenery_focus: -2.1,
    cult_following: 1.1,
    music_focus: -2.3,
  }),
  makeFilm('f-5', 'Synthetic Study E (Partial Missing Data)', {
    scifi: 3.4,
    intellectual: null,
    romance: null,
    action_and_battle: -1.8,
    horror: null,
    child_suitability: null,
    criminal_intrigue: null,
    debauchery: null,
    us_minority_representation: null,
    water_and_scenery_focus: null,
    cult_following: null,
    music_focus: null,
  }),
  makeFilm('f-6', 'Synthetic Study F (Tie Alpha)', {
    scifi: 2.0,
    intellectual: 2.0,
    romance: 0.0,
    action_and_battle: 0.0,
    horror: 0.0,
    child_suitability: 0.0,
    criminal_intrigue: 0.0,
    debauchery: 0.0,
    us_minority_representation: 0.0,
    water_and_scenery_focus: 0.0,
    cult_following: 0.0,
    music_focus: 0.0,
  }),
  makeFilm('f-7', 'Synthetic Study G (Tie Beta)', {
    scifi: 2.0,
    intellectual: 2.0,
    romance: 0.0,
    action_and_battle: 0.0,
    horror: 0.0,
    child_suitability: 0.0,
    criminal_intrigue: 0.0,
    debauchery: 0.0,
    us_minority_representation: 0.0,
    water_and_scenery_focus: 0.0,
    cult_following: 0.0,
    music_focus: 0.0,
  }),
];

describe('Verified dimensions catalogue', () => {
  it('preserves exactly twelve verified film dimensions and twelve series dimensions', () => {
    expect(FILM_DIMENSIONS).toHaveLength(12);
    expect(SERIES_DIMENSIONS).toHaveLength(12);
    expect(FILM_DIMENSIONS.map((d) => d.key)).toEqual([
      'scifi',
      'intellectual',
      'romance',
      'action_and_battle',
      'horror',
      'child_suitability',
      'criminal_intrigue',
      'debauchery',
      'us_minority_representation',
      'water_and_scenery_focus',
      'cult_following',
      'music_focus',
    ]);
  });
});

describe('Mode A — Describe what you want', () => {
  it('ignores disabled dimensions completely', () => {
    const res1 = recommendByPreferences(TEST_CATALOG, {
      preferences: [
        { key: 'scifi', enabled: true, target: 3.4 },
        { key: 'intellectual', enabled: true, target: 3.1 },
      ],
    });
    const res2 = recommendByPreferences(TEST_CATALOG, {
      preferences: [
        { key: 'scifi', enabled: true, target: 3.4 },
        { key: 'intellectual', enabled: true, target: 3.1 },
        { key: 'music_focus', enabled: false, target: 4.0, weight: 3 },
        { key: 'horror', enabled: false, target: 4.0, weight: 3 },
      ],
    });
    expect(res1.results.map((r) => [r.content.id, r.similarity])).toEqual(
      res2.results.map((r) => [r.content.id, r.similarity]),
    );
    expect(res1.results[0]?.content.id).toBe('f-1');
    expect(res1.results[0]?.fitScore).toBe(100);
  });

  it('distinguishes missing (null) values from neutral (0) and omits insufficient coverage', () => {
    const res = recommendByPreferences(TEST_CATALOG, {
      preferences: [
        { key: 'scifi', enabled: true, target: 3.4 },
        { key: 'intellectual', enabled: true, target: 0.0 },
        { key: 'romance', enabled: true, target: 0.0 },
      ],
      minCoverageRatio: 0.6,
    });
    // f-5 only has 1 of 3 active dimensions rated (33% < 60%), so it must NOT be treated as neutral 0!
    expect(res.results.find((r) => r.content.id === 'f-5')).toBeUndefined();
    expect(res.insufficientDataCount).toBe(1);
  });

  it('exposes missing dimensions explicitly when coverage passes threshold', () => {
    const res = recommendByPreferences(TEST_CATALOG, {
      preferences: [
        { key: 'scifi', enabled: true, target: 3.4 },
        { key: 'intellectual', enabled: true, target: 0.0 },
      ],
      minCoverageRatio: 0.5,
    });
    const partial = res.results.find((r) => r.content.id === 'f-5');
    expect(partial).toBeDefined();
    expect(partial?.explanation.missingDimensions).toContain('Intellectual');
    expect(partial?.explanation.confidence).toBe('low');
    // Unknown dimension must never appear in matchedDimensions
    expect(partial?.explanation.matchedDimensions.map((d) => d.key)).not.toContain('intellectual');
  });

  it('respects importance weights, exclusions, and deterministic tie-breaking', () => {
    const res = recommendByPreferences(TEST_CATALOG, {
      preferences: [
        { key: 'scifi', enabled: true, target: 2.0, weight: 1 },
        { key: 'intellectual', enabled: true, target: 2.0, weight: 3 },
      ],
      excludeIds: ['f-1'],
    });
    expect(res.results.find((r) => r.content.id === 'f-1')).toBeUndefined();
    expect(res.results[0]?.content.id).toBe('f-6');
    expect(res.results[1]?.content.id).toBe('f-7');
    expect(res.results[0]?.fitScore).toBe(100);
    expect(res.results[1]?.fitScore).toBe(100);
  });

  it('returns useful empty notice when zero dimensions enabled', () => {
    const res = recommendByPreferences(TEST_CATALOG, {
      preferences: [{ key: 'scifi', enabled: false, target: 2 }],
    });
    expect(res.results).toHaveLength(0);
    expect(res.notices.length).toBeGreaterThan(0);
  });
});

describe('Mode B — Start from films you like', () => {
  it('excludes reference films, ranks nearest neighbor #1, and reports per-reference contributions', () => {
    const res = recommendFromReferences(TEST_CATALOG, {
      referenceIds: ['f-1'],
      strategy: 'mean-similarity',
    });
    expect(res.results.find((r) => r.content.id === 'f-1')).toBeUndefined();
    expect(res.results[0]?.content.id).toBe('f-2');
    expect(res.results[0]?.explanation.referenceContributions).toHaveLength(1);
    expect(res.results[0]?.explanation.referenceContributions[0]?.referenceId).toBe('f-1');
  });

  it('supports multiple references across mean-similarity, centroid, and max-similarity strategies', () => {
    const meanRes = recommendFromReferences(TEST_CATALOG, {
      referenceIds: ['f-1', 'f-4'],
      strategy: 'mean-similarity',
    });
    const centroidRes = recommendFromReferences(TEST_CATALOG, {
      referenceIds: ['f-1', 'f-4'],
      strategy: 'centroid',
    });
    const maxRes = recommendFromReferences(TEST_CATALOG, {
      referenceIds: ['f-1', 'f-4'],
      strategy: 'max-similarity',
    });
    expect(meanRes.results.length).toBeGreaterThan(0);
    expect(centroidRes.results.length).toBeGreaterThan(0);
    expect(maxRes.results[0]?.content.id).toBe('f-2');
    expect(meanRes.results[0]?.explanation.referenceContributions).toHaveLength(2);
  });
});

describe('Graph builder, comparison, statistics, and evolving taste', () => {
  it('builds a bounded focal graph where every edge carries verified shared dimensions', () => {
    const graph = buildFocalGraph(TEST_CATALOG[0]!, TEST_CATALOG, { limit: 4 });
    expect(graph.focalId).toBe('f-1');
    expect(graph.nodes[0]?.role).toBe('focal');
    expect(graph.nodes.length).toBeLessThanOrEqual(5);
    for (const edge of graph.edges) {
      expect(edge.sharedDimensions.length).toBeGreaterThan(0);
      expect(edge.similarity).toBeGreaterThan(0);
      expect(edge.similarity).toBeLessThanOrEqual(1);
    }

    const resGraph = buildResultsGraph(TEST_CATALOG.slice(0, 4), ['f-1']);
    expect(resGraph).not.toBeNull();
    expect(resGraph!.nodes).toHaveLength(4);
    expect(resGraph!.edges.length).toBeGreaterThanOrEqual(3);
  });

  it('compares multiple films and exposes agreements, contrasts, and missing values', () => {
    const cmp = compareContentItems([TEST_CATALOG[0]!, TEST_CATALOG[2]!, TEST_CATALOG[4]!]);
    expect(cmp.dimensions).toHaveLength(12);
    expect(cmp.biggestContrasts[0]?.spread).toBeGreaterThan(5);
    const intellectualRow = cmp.dimensions.find((d) => d.key === 'intellectual');
    expect(intellectualRow?.missingIds).toContain('f-5');
    expect(cmp.pairwise.length).toBeGreaterThanOrEqual(1);
  });

  it('prevents cross-domain comparisons (film vs series)', () => {
    const series = makeFilm('s-1', 'Synthetic Series 1', { critical_acclaim: 3.0 }, 'series');
    expect(() => compareContentItems([TEST_CATALOG[0]!, series])).toThrow();
    expect(computePairwiseSimilarity(TEST_CATALOG[0]!, series)).toBeNull();
  });

  it('computes accurate histograms and percentiles', () => {
    const hists = computeDimensionHistograms(TEST_CATALOG, 'film', 8);
    expect(hists).toHaveLength(12);
    const intHist = hists.find((h) => h.key === 'intellectual')!;
    expect(intHist.missingCount).toBe(1);
    expect(intHist.count).toBe(6);

    const pct = computePercentilesForContent(TEST_CATALOG[0]!, TEST_CATALOG);
    expect(pct['intellectual']).toBeGreaterThan(80);
    expect(computePercentilesForContent(TEST_CATALOG[4]!, TEST_CATALOG)['intellectual']).toBeNull();
  });

  it('derives independent library states and separates enduring taste from recent drift & contexts', () => {
    const events: TasteEvent[] = [
      // Long ago (240 days ago): liked quiet sci-fi
      { id: 'e1', userId: 'u1', contentId: 'f-1', eventType: 'liked', value: null, createdAt: '2026-04-10T10:00:00.000Z' },
      { id: 'e2', userId: 'u1', contentId: 'f-1', eventType: 'watched', value: null, createdAt: '2026-04-10T10:05:00.000Z' },
      { id: 'e3', userId: 'u1', contentId: 'f-1', eventType: 'rated', value: 5, createdAt: '2026-04-10T10:06:00.000Z' },
      // Recent (2 days ago): liked crime thriller -> creates recent drift on criminal_intrigue & scifi
      { id: 'e4', userId: 'u1', contentId: 'f-4', eventType: 'liked', value: null, createdAt: '2026-12-06T20:00:00.000Z' },
      // Contextual choice (family musical watched in a temporary context) -> must NOT overwrite enduring taste
      { id: 'e5', userId: 'u1', contentId: 'f-3', eventType: 'liked', value: null, contextId: 'ctx-family', createdAt: '2026-12-07T18:00:00.000Z' },
      // Dismissed a title -> independent from watched
      { id: 'e6', userId: 'u1', contentId: 'f-2', eventType: 'dismissed', value: null, createdAt: '2026-12-07T19:00:00.000Z' },
    ];

    const lib = deriveLibraryState(events);
    const f1State = lib.find((i) => i.contentId === 'f-1')!;
    expect(f1State.watched).toBe(true);
    expect(f1State.rating).toBe(5);
    expect(f1State.reaction).toBe('liked');
    expect(f1State.inWatchlist).toBe(false);
    expect(lib.find((i) => i.contentId === 'f-2')?.dismissed).toBe(true);

    const catalogMap = new Map(TEST_CATALOG.map((c) => [c.id, c]));
    const taste = computeEvolvingTasteProfile(events, catalogMap, 'film', new Date('2026-12-08T12:00:00.000Z'));
    const scifiDim = taste.dimensions.find((d) => d.key === 'scifi')!;
    const crimeDim = taste.dimensions.find((d) => d.key === 'criminal_intrigue')!;
    expect(scifiDim.enduringTarget).not.toBeNull();
    expect(scifiDim.recentTarget).not.toBeNull();
    // Recent liking of crime thriller + family musical pulls recent scifi lower than enduring scifi
    expect(scifiDim.drift!).toBeLessThan(-0.5);
    expect(crimeDim.drift!).toBeGreaterThan(0.5);
    // Contextual family musical (child_suitability +3.7) must NOT have pulled enduring child_suitability positive
    const childDim = taste.dimensions.find((d) => d.key === 'child_suitability')!;
    expect(childDim.enduringTarget!).toBeLessThan(0);
    expect(distanceToSimilarity(0)).toBe(1);
    expect(distanceToSimilarity(8)).toBe(0);
  });
});
