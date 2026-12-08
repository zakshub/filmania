import type { ContentDomain, DimensionDefinition } from './types.js';

export const ENGINE_MODEL_VERSION = 'filmania-v1.0.0';
export const DIMENSION_SCALE_MIN = -4;
export const DIMENSION_SCALE_MAX = 4;
export const DIMENSION_SCALE_SPAN = DIMENSION_SCALE_MAX - DIMENSION_SCALE_MIN; // 8

/**
 * Verified MovieDive twelve film dimensions.
 * Source: GET https://www.mooremetrics.com/wp-json/mooremetrics/v1/domains/moviedive/characteristics
 * Verified date: 2026-12-08.
 * Scale: -4 to +4 (0 is NOT the catalogue mean).
 */
export const FILM_DIMENSIONS: readonly DimensionDefinition[] = [
  {
    key: 'scifi',
    domain: 'film',
    label: 'Sci-fi',
    shortLabel: 'Sci-fi',
    description: 'Science fiction: the future, space, and technology that does not exist yet.',
    lowLabel: 'No sci-fi',
    highLabel: 'Pure sci-fi',
    defaultOn: true,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'intellectual',
    domain: 'film',
    label: 'Intellectual',
    shortLabel: 'Intellectual',
    description: 'How much the film asks of you: ideas, ambiguity, and slow burns.',
    lowLabel: 'Easy watching',
    highLabel: 'Demanding',
    defaultOn: true,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'romance',
    domain: 'film',
    label: 'Romance',
    shortLabel: 'Romance',
    description: 'How central a love story is.',
    lowLabel: 'No romance',
    highLabel: 'Love story',
    defaultOn: true,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'action_and_battle',
    domain: 'film',
    label: 'Action and battle',
    shortLabel: 'Action',
    description: 'Fights, chases, battles, and spectacle.',
    lowLabel: 'Quiet',
    highLabel: 'Non-stop action',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'horror',
    domain: 'film',
    label: 'Horror',
    shortLabel: 'Horror',
    description: 'Fear, dread, and things that go bump in the night.',
    lowLabel: 'Not scary',
    highLabel: 'Terrifying',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'child_suitability',
    domain: 'film',
    label: 'Suitable for children',
    shortLabel: 'Family',
    description: 'Whether the whole family can watch.',
    lowLabel: 'Adults only',
    highLabel: 'Family-friendly',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'criminal_intrigue',
    domain: 'film',
    label: 'Criminal intrigue',
    shortLabel: 'Crime',
    description: 'Heists, cons, detectives, and the underworld.',
    lowLabel: 'No crime',
    highLabel: 'Crime story',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'debauchery',
    domain: 'film',
    label: 'Debauchery',
    shortLabel: 'Excess',
    description: 'Sex, drugs, and general excess.',
    lowLabel: 'Wholesome',
    highLabel: 'Debauched',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'us_minority_representation',
    domain: 'film',
    label: 'U.S. minority representation',
    shortLabel: 'Representation',
    description: 'How prominently U.S. minority communities and their stories feature.',
    lowLabel: 'Less',
    highLabel: 'More',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'water_and_scenery_focus',
    domain: 'film',
    label: 'Water and scenery',
    shortLabel: 'Scenery',
    description: 'Oceans, landscapes, and the natural world on screen.',
    lowLabel: 'Indoors',
    highLabel: 'Scenic',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'cult_following',
    domain: 'film',
    label: 'Cult following',
    shortLabel: 'Cult',
    description: 'Films with a devoted, offbeat fan base.',
    lowLabel: 'Mainstream',
    highLabel: 'Cult classic',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'music_focus',
    domain: 'film',
    label: 'Music',
    shortLabel: 'Music',
    description: 'Musicals, concerts, and films built around music.',
    lowLabel: 'Not musical',
    highLabel: 'All about music',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics MovieDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
];

/**
 * Verified ShowDive twelve television series dimensions (separate domain — never mixed with films).
 * Source: https://www.mooremetrics.com/api-docs/ (verified 2026-12-08).
 */
export const SERIES_DIMENSIONS: readonly DimensionDefinition[] = [
  {
    key: 'critical_acclaim',
    domain: 'series',
    label: 'Critical acclaim',
    shortLabel: 'Acclaim',
    description: 'Critical reception and prestige consensus.',
    lowLabel: 'Panned',
    highLabel: 'Acclaimed',
    defaultOn: true,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'child_suitability',
    domain: 'series',
    label: 'Suitable for children',
    shortLabel: 'Family',
    description: 'Whether the whole family can watch.',
    lowLabel: 'Adults only',
    highLabel: 'Family-friendly',
    defaultOn: true,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'sci_fi_elements',
    domain: 'series',
    label: 'Sci-fi',
    shortLabel: 'Sci-fi',
    description: 'Science fiction themes, worlds, and speculative technology.',
    lowLabel: 'No sci-fi',
    highLabel: 'Pure sci-fi',
    defaultOn: true,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'fantasy_elements',
    domain: 'series',
    label: 'Fantasy',
    shortLabel: 'Fantasy',
    description: 'Magic, myth, and fantastical worlds.',
    lowLabel: 'No fantasy',
    highLabel: 'Fantasy',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'action_and_adventure',
    domain: 'series',
    label: 'Action and adventure',
    shortLabel: 'Action',
    description: 'Physical stakes, chases, combat, and adventure.',
    lowLabel: 'Quiet',
    highLabel: 'Action-packed',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'crime_focus',
    domain: 'series',
    label: 'Crime',
    shortLabel: 'Crime',
    description: 'Investigations, syndicates, legal or underworld focus.',
    lowLabel: 'No crime',
    highLabel: 'Crime story',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'comedy',
    domain: 'series',
    label: 'Comedy',
    shortLabel: 'Comedy',
    description: 'Comedic intent versus dramatic seriousness.',
    lowLabel: 'Serious',
    highLabel: 'Comedy',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'animation_and_cgi',
    domain: 'series',
    label: 'Animation and CGI',
    shortLabel: 'Animation',
    description: 'Animated medium versus live-action production.',
    lowLabel: 'Live action',
    highLabel: 'Animated',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'documentary_realism',
    domain: 'series',
    label: 'Documentary realism',
    shortLabel: 'Documentary',
    description: 'Non-fiction documentary presentation versus scripted fiction.',
    lowLabel: 'Fiction',
    highLabel: 'Documentary',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'asian_influence',
    domain: 'series',
    label: 'Asian influence',
    shortLabel: 'Asian',
    description: 'Prominence of Asian cultural settings, traditions, or storytelling.',
    lowLabel: 'Less',
    highLabel: 'More',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'feminist_elements',
    domain: 'series',
    label: 'Feminist elements',
    shortLabel: 'Feminist',
    description: 'Prominence of feminist themes and perspectives.',
    lowLabel: 'Less',
    highLabel: 'More',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
  {
    key: 'us_minority_representation',
    domain: 'series',
    label: 'U.S. minority representation',
    shortLabel: 'Representation',
    description: 'Prominence of U.S. minority communities and stories.',
    lowLabel: 'Less',
    highLabel: 'More',
    defaultOn: false,
    range: { min: -4, max: 4 },
    source: 'MooreMetrics ShowDive API v2.0.0',
    verifiedDate: '2026-12-08',
  },
];

export function getDimensionsForDomain(domain: ContentDomain): readonly DimensionDefinition[] {
  return domain === 'series' ? SERIES_DIMENSIONS : FILM_DIMENSIONS;
}

export function getDimensionMap(domain: ContentDomain): ReadonlyMap<string, DimensionDefinition> {
  return new Map(getDimensionsForDomain(domain).map((d) => [d.key, d]));
}

export function isValidScore(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= DIMENSION_SCALE_MIN &&
    value <= DIMENSION_SCALE_MAX
  );
}

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(DIMENSION_SCALE_MIN, Math.min(DIMENSION_SCALE_MAX, value));
}

/**
 * Describes where a score sits along its verified low/high pole labels without fabricating claims.
 */
export function describeScorePosition(dim: DimensionDefinition, value: number): string {
  if (value >= 2.2) return `strongly ${dim.highLabel.toLowerCase()}`;
  if (value >= 0.75) return `leaning ${dim.highLabel.toLowerCase()}`;
  if (value <= -2.2) return `strongly ${dim.lowLabel.toLowerCase()}`;
  if (value <= -0.75) return `leaning ${dim.lowLabel.toLowerCase()}`;
  return `mid-scale on ${dim.label.toLowerCase()}`;
}
