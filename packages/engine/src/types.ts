export type ContentKind = 'film' | 'series' | 'episode';
export type ContentDomain = 'film' | 'series';

export interface DimensionDefinition {
  readonly key: string;
  readonly domain: ContentDomain;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly lowLabel: string;
  readonly highLabel: string;
  readonly defaultOn: boolean;
  readonly range: { readonly min: number; readonly max: number };
  readonly source: string;
  readonly verifiedDate: string;
}

export interface DataProvenance {
  readonly provider: string;
  readonly datasetVersion: string;
  readonly retrievedAt: string;
  readonly sourceUrl: string;
  readonly termsUrl?: string;
  readonly synthetic: boolean;
  readonly attribution: string;
  readonly estimateDisclosure: string;
}

export interface ExternalIds {
  readonly mooremetrics?: string;
  readonly tmdb?: number;
  readonly imdb?: string;
  readonly wikidata?: string;
  readonly wikipediaUrl?: string;
}

export interface DimensionScoreEntry {
  readonly value: number | null;
  readonly confidence?: 'high' | 'medium' | 'low' | 'unknown';
  readonly source?: string;
}

export interface ContentRecord {
  readonly id: string;
  readonly kind: ContentKind;
  readonly domain: ContentDomain;
  readonly parentId?: string;
  readonly seasonNumber?: number;
  readonly episodeNumber?: number;
  readonly canonicalTitle: string;
  readonly displayTitle: string;
  readonly releaseYear: number | null;
  readonly subtitle?: string;
  readonly synopsis?: string;
  readonly runtimeMinutes?: number | null;
  readonly language?: string;
  readonly posterUrl?: string | null;
  readonly posterAttribution?: string | null;
  readonly externalIds: ExternalIds;
  /** Map of verified dimension key -> numeric score in [-4, 4] or null when unknown. */
  readonly scores: Readonly<Record<string, number | null>>;
  readonly provenance: {
    readonly provider: string;
    readonly datasetVersion: string;
    readonly synthetic: boolean;
  };
}

export interface DimensionHistogram {
  readonly key: string;
  readonly bins: readonly number[];
  readonly binEdges: readonly number[];
  readonly count: number;
  readonly missingCount: number;
  readonly mean: number | null;
  readonly median: number | null;
  readonly stdDev: number | null;
}

export interface DimensionPreferenceInput {
  readonly key: string;
  readonly enabled: boolean;
  /** Target value on [-4, 4]. Ignored when enabled is false. */
  readonly target: number;
  /** Non-negative importance weight (default 1.0; e.g. 1 = Normal, 2 = High, 3 = Essential). */
  readonly weight?: number;
}

export interface PreferenceDiscoveryRequest {
  readonly domain?: ContentDomain;
  readonly preferences: readonly DimensionPreferenceInput[];
  readonly excludeIds?: readonly string[];
  readonly limit?: number;
  readonly minCoverageRatio?: number;
  /** Optional temporary context blend applied transparently without altering enduring taste. */
  readonly contextBlend?: {
    readonly name: string;
    readonly strength: number; // 0..1
    readonly targets: Readonly<Record<string, number>>;
  };
}

export type AggregationStrategy = 'mean-similarity' | 'centroid' | 'max-similarity';

export interface ReferenceDiscoveryRequest {
  readonly domain?: ContentDomain;
  readonly referenceIds: readonly string[];
  readonly strategy?: AggregationStrategy;
  readonly excludeIds?: readonly string[];
  readonly limit?: number;
  readonly minSharedDimensions?: number;
}

export interface DimensionContribution {
  readonly key: string;
  readonly label: string;
  readonly candidateValue: number;
  readonly targetValue: number;
  readonly delta: number;
  readonly absDelta: number;
  readonly weight: number;
  readonly alignment: number; // 0..1 where 1 = exact match on [-4, 4]
  readonly directionPhrase: string;
}

export interface ReferenceContribution {
  readonly referenceId: string;
  readonly referenceTitle: string;
  readonly similarity: number; // 0..1
  readonly sharedDimensions: number;
  readonly strongestSharedKeys: readonly string[];
}

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface RecommendationExplanation {
  readonly mode: 'preferences' | 'references';
  readonly summary: string;
  readonly matchedDimensions: readonly DimensionContribution[];
  readonly differingDimensions: readonly DimensionContribution[];
  readonly missingDimensions: readonly string[];
  readonly influencingPreferences: readonly string[];
  readonly referenceContributions: readonly ReferenceContribution[];
  readonly confidence: ConfidenceLevel;
  readonly confidenceReason: string;
  readonly coverage: {
    readonly compared: number;
    readonly requested: number;
    readonly ratio: number;
  };
  readonly provenanceNote: string;
}

export interface RecommendationItem {
  readonly rank: number;
  readonly content: ContentRecord;
  /** Rounded 0..100 closeness index (never claiming false decimal precision). */
  readonly fitScore: number;
  /** Raw normalized similarity in [0, 1] used for deterministic ranking & graph weights. */
  readonly similarity: number;
  /** Weighted RMS distance on [-4, 4] scale (0 = exact match, 8 = opposite extremes) where applicable. */
  readonly distance: number;
  readonly explanation: RecommendationExplanation;
}

export interface DiscoveryResponse {
  readonly mode: 'preferences' | 'references';
  readonly domain: ContentDomain;
  readonly modelVersion: string;
  readonly datasetVersion: string;
  readonly strategy?: AggregationStrategy;
  readonly activeDimensionCount: number;
  readonly matchedReferences?: readonly Pick<ContentRecord, 'id' | 'displayTitle' | 'releaseYear'>[];
  readonly unmatchedReferenceIds?: readonly string[];
  readonly contextApplied?: { readonly name: string; readonly strength: number } | null;
  readonly totalEligible: number;
  readonly insufficientDataCount: number;
  readonly results: readonly RecommendationItem[];
  readonly notices: readonly string[];
}

export interface GraphNode {
  readonly id: string;
  readonly content: ContentRecord;
  readonly role: 'focal' | 'neighbor' | 'reference' | 'result';
  readonly rank: number;
  readonly similarityToFocus: number;
  readonly degree: number;
  readonly dominantDimensions: readonly {
    readonly key: string;
    readonly label: string;
    readonly value: number;
    readonly poleLabel: string;
  }[];
}

export interface GraphEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly similarity: number; // 0..1
  readonly distance: number;
  readonly kind: 'focal-neighbor' | 'cross-link' | 'result-link';
  readonly sharedDimensions: readonly {
    readonly key: string;
    readonly label: string;
    readonly averageValue: number;
    readonly delta: number;
  }[];
  readonly divergingDimension: {
    readonly key: string;
    readonly label: string;
    readonly delta: number;
  } | null;
  readonly label: string;
  readonly modelVersion: string;
}

export interface GraphNeighborhood {
  readonly focalId: string;
  readonly domain: ContentDomain;
  readonly modelVersion: string;
  readonly datasetVersion: string;
  readonly nodes: readonly GraphNode[];
  readonly edges: readonly GraphEdge[];
  readonly edgeMappingNote: string;
}

export interface ComparisonDimensionRow {
  readonly key: string;
  readonly label: string;
  readonly lowLabel: string;
  readonly highLabel: string;
  readonly values: Readonly<Record<string, number | null>>;
  readonly spread: number | null;
  readonly knownCount: number;
  readonly missingIds: readonly string[];
}

export interface PairwiseComparison {
  readonly sourceId: string;
  readonly targetId: string;
  readonly similarity: number;
  readonly fitScore: number;
  readonly sharedDimensions: number;
  readonly closestKeys: readonly string[];
  readonly mostDifferentKeys: readonly string[];
}

export interface FilmComparisonResult {
  readonly domain: ContentDomain;
  readonly modelVersion: string;
  readonly items: readonly ContentRecord[];
  readonly dimensions: readonly ComparisonDimensionRow[];
  readonly strongestAgreements: readonly ComparisonDimensionRow[];
  readonly biggestContrasts: readonly ComparisonDimensionRow[];
  readonly pairwise: readonly PairwiseComparison[];
}

export type TasteEventType =
  | 'watchlist_add'
  | 'watchlist_remove'
  | 'watched'
  | 'unwatched'
  | 'rated'
  | 'liked'
  | 'disliked'
  | 'reaction_clear'
  | 'dismissed'
  | 'undismissed';

export interface TasteEvent {
  readonly id: string;
  readonly userId: string;
  readonly contentId: string;
  readonly eventType: TasteEventType;
  /** Numeric value (e.g. rating 1..5) when relevant. */
  readonly value: number | null;
  readonly contextId?: string | null;
  readonly note?: string | null;
  readonly createdAt: string; // ISO-8601 timestamp
}

export interface DerivedLibraryItem {
  readonly contentId: string;
  readonly inWatchlist: boolean;
  readonly watched: boolean;
  readonly rating: number | null; // 1..5
  readonly reaction: 'liked' | 'disliked' | null;
  readonly dismissed: boolean;
  readonly updatedAt: string;
  readonly watchedAt: string | null;
}

export interface TasteDimensionEstimate {
  readonly key: string;
  readonly label: string;
  readonly lowLabel: string;
  readonly highLabel: string;
  readonly enduringTarget: number | null;
  readonly recentTarget: number | null;
  readonly drift: number | null; // recent - enduring
  readonly enduringWeight: number;
  readonly recentWeight: number;
  readonly sampleCount: number;
}

export interface TasteTimelinePoint {
  readonly month: string; // YYYY-MM
  readonly eventCount: number;
  readonly positiveCount: number;
  readonly negativeCount: number;
  readonly topDimensions: readonly { readonly key: string; readonly label: string; readonly value: number }[];
}

export interface EvolvingTasteProfile {
  readonly domain: ContentDomain;
  readonly modelVersion: string;
  readonly generatedAt: string;
  readonly totalSignalEvents: number;
  readonly positiveSignals: number;
  readonly negativeSignals: number;
  readonly enduringHalfLifeDays: number;
  readonly recentHalfLifeDays: number;
  readonly dimensions: readonly TasteDimensionEstimate[];
  readonly strongestAffinities: readonly TasteDimensionEstimate[];
  readonly biggestRecentShifts: readonly TasteDimensionEstimate[];
  readonly timeline: readonly TasteTimelinePoint[];
  readonly transparencyNote: string;
}

export interface SavedContextProfile {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly targets: Readonly<Record<string, number>>;
  readonly createdAt: string;
}
