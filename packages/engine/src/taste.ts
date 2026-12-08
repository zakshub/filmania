import {
  ENGINE_MODEL_VERSION,
  clampScore,
  getDimensionsForDomain,
  isValidScore,
} from './dimensions.js';
import type {
  ContentDomain,
  ContentRecord,
  DerivedLibraryItem,
  EvolvingTasteProfile,
  TasteDimensionEstimate,
  TasteEvent,
  TasteTimelinePoint,
} from './types.js';

export const ENDURING_HALF_LIFE_DAYS = 180;
export const RECENT_HALF_LIFE_DAYS = 21;
const MS_PER_DAY = 86_400_000;

/**
 * Reconstructs current per-title library state cleanly from an append-only event stream.
 * Watch status, watchlist, rating, reaction (like/dislike), and dismissal remain strictly independent.
 */
export function deriveLibraryState(events: readonly TasteEvent[]): readonly DerivedLibraryItem[] {
  const ordered = [...events].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
  const map = new Map<string, {
    contentId: string;
    inWatchlist: boolean;
    watched: boolean;
    rating: number | null;
    reaction: 'liked' | 'disliked' | null;
    dismissed: boolean;
    updatedAt: string;
    watchedAt: string | null;
  }>();

  for (const ev of ordered) {
    let entry = map.get(ev.contentId);
    if (!entry) {
      entry = {
        contentId: ev.contentId,
        inWatchlist: false,
        watched: false,
        rating: null,
        reaction: null,
        dismissed: false,
        updatedAt: ev.createdAt,
        watchedAt: null,
      };
      map.set(ev.contentId, entry);
    }

    entry.updatedAt = ev.createdAt;
    switch (ev.eventType) {
      case 'watchlist_add':
        entry.inWatchlist = true;
        break;
      case 'watchlist_remove':
        entry.inWatchlist = false;
        break;
      case 'watched':
        entry.watched = true;
        entry.watchedAt = ev.createdAt;
        break;
      case 'unwatched':
        entry.watched = false;
        entry.watchedAt = null;
        break;
      case 'rated':
        entry.rating = ev.value !== null && ev.value >= 1 && ev.value <= 5 ? Math.round(ev.value) : null;
        break;
      case 'liked':
        entry.reaction = 'liked';
        break;
      case 'disliked':
        entry.reaction = 'disliked';
        break;
      case 'reaction_clear':
        entry.reaction = null;
        break;
      case 'dismissed':
        entry.dismissed = true;
        break;
      case 'undismissed':
        entry.dismissed = false;
        break;
    }
  }

  return Array.from(map.values())
    .filter((i) => i.inWatchlist || i.watched || i.rating !== null || i.reaction !== null || i.dismissed)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function eventSignalStrength(ev: TasteEvent): number {
  switch (ev.eventType) {
    case 'liked':
      return 1.25;
    case 'disliked':
      return -1.1;
    case 'dismissed':
      return -0.5;
    case 'watchlist_add':
      return 0.45;
    case 'rated': {
      if (ev.value === null) return 0;
      if (ev.value >= 5) return 1.8;
      if (ev.value >= 4) return 1.15;
      if (ev.value === 3) return 0.15;
      if (ev.value === 2) return -0.8;
      return -1.4;
    }
    default:
      return 0;
  }
}

function decayWeight(ageDays: number, halfLifeDays: number): number {
  const safeAge = Math.max(0, ageDays);
  return Math.pow(0.5, safeAge / halfLifeDays);
}

/**
 * Derives an inspectable evolving taste profile separating:
 * - Enduring taste (180-day half-life)
 * - Recent drift (21-day half-life)
 * Contextual/temporary intent events (with contextId set) are excluded from rewriting enduring taste.
 */
export function computeEvolvingTasteProfile(
  events: readonly TasteEvent[],
  catalogById: ReadonlyMap<string, ContentRecord>,
  domain: ContentDomain = 'film',
  now: Date = new Date(),
): EvolvingTasteProfile {
  const dims = getDimensionsForDomain(domain);
  const nowMs = now.getTime();

  const enduringPosNum: Record<string, number> = {};
  const enduringPosDen: Record<string, number> = {};
  const enduringNegShift: Record<string, number> = {};
  const recentPosNum: Record<string, number> = {};
  const recentPosDen: Record<string, number> = {};
  const recentNegShift: Record<string, number> = {};
  const sampleCounts: Record<string, number> = {};

  for (const d of dims) {
    enduringPosNum[d.key] = 0;
    enduringPosDen[d.key] = 0;
    enduringNegShift[d.key] = 0;
    recentPosNum[d.key] = 0;
    recentPosDen[d.key] = 0;
    recentNegShift[d.key] = 0;
    sampleCounts[d.key] = 0;
  }

  let totalSignalEvents = 0;
  let positiveSignals = 0;
  let negativeSignals = 0;

  // Group signals by month for longitudinal timeline
  const monthBuckets = new Map<
    string,
    {
      eventCount: number;
      positiveCount: number;
      negativeCount: number;
      dimNum: Record<string, number>;
      dimDen: Record<string, number>;
    }
  >();

  for (const ev of events) {
    const content = catalogById.get(ev.contentId);
    if (!content || content.domain !== domain) continue;
    const rawSignal = eventSignalStrength(ev);
    if (rawSignal === 0) continue;

    // Never allow temporary contextual choices to silently rewrite enduring or organic recent taste
    if (ev.contextId) {
      continue;
    }

    const ts = Date.parse(ev.createdAt);
    const ageDays = Number.isFinite(ts) ? Math.max(0, (nowMs - ts) / MS_PER_DAY) : 0;
    const wEnduring = decayWeight(ageDays, ENDURING_HALF_LIFE_DAYS);
    const wRecent = decayWeight(ageDays, RECENT_HALF_LIFE_DAYS);

    totalSignalEvents++;
    if (rawSignal > 0) positiveSignals++;
    else negativeSignals++;

    const monthKey = ev.createdAt.slice(0, 7);
    let bucket = monthBuckets.get(monthKey);
    if (!bucket) {
      bucket = { eventCount: 0, positiveCount: 0, negativeCount: 0, dimNum: {}, dimDen: {} };
      monthBuckets.set(monthKey, bucket);
    }
    bucket.eventCount++;
    if (rawSignal > 0) bucket.positiveCount++;
    else bucket.negativeCount++;

    for (const dim of dims) {
      const score = content.scores[dim.key];
      if (!isValidScore(score)) continue;
      sampleCounts[dim.key] = (sampleCounts[dim.key] ?? 0) + 1;

      if (rawSignal > 0) {
        if (wEnduring > 0) {
          enduringPosNum[dim.key] = (enduringPosNum[dim.key] ?? 0) + rawSignal * wEnduring * score;
          enduringPosDen[dim.key] = (enduringPosDen[dim.key] ?? 0) + rawSignal * wEnduring;
        }
        recentPosNum[dim.key] = (recentPosNum[dim.key] ?? 0) + rawSignal * wRecent * score;
        recentPosDen[dim.key] = (recentPosDen[dim.key] ?? 0) + rawSignal * wRecent;

        bucket.dimNum[dim.key] = (bucket.dimNum[dim.key] ?? 0) + rawSignal * score;
        bucket.dimDen[dim.key] = (bucket.dimDen[dim.key] ?? 0) + rawSignal;
      } else {
        // Negative signals gently nudge away from the disliked film's extreme qualities without dominating
        const mag = Math.abs(rawSignal);
        if (wEnduring > 0) {
          enduringNegShift[dim.key] = (enduringNegShift[dim.key] ?? 0) - mag * wEnduring * score * 0.25;
        }
        recentNegShift[dim.key] = (recentNegShift[dim.key] ?? 0) - mag * wRecent * score * 0.25;
      }
    }
  }

  const dimensions: TasteDimensionEstimate[] = dims.map((dim) => {
    const eDen = enduringPosDen[dim.key] ?? 0;
    const rDen = recentPosDen[dim.key] ?? 0;

    const enduringTarget =
      eDen > 0.05
        ? Number(clampScore(((enduringPosNum[dim.key] ?? 0) + (enduringNegShift[dim.key] ?? 0)) / eDen).toFixed(2))
        : null;
    const recentTarget =
      rDen > 0.05
        ? Number(clampScore(((recentPosNum[dim.key] ?? 0) + (recentNegShift[dim.key] ?? 0)) / rDen).toFixed(2))
        : null;
    const drift =
      enduringTarget !== null && recentTarget !== null
        ? Number((recentTarget - enduringTarget).toFixed(2))
        : null;

    return {
      key: dim.key,
      label: dim.label,
      lowLabel: dim.lowLabel,
      highLabel: dim.highLabel,
      enduringTarget,
      recentTarget,
      drift,
      enduringWeight: Number(eDen.toFixed(2)),
      recentWeight: Number(rDen.toFixed(2)),
      sampleCount: sampleCounts[dim.key] ?? 0,
    };
  });

  const strongestAffinities = [...dimensions]
    .filter((d) => d.enduringTarget !== null)
    .sort((a, b) => Math.abs(b.enduringTarget!) - Math.abs(a.enduringTarget!))
    .slice(0, 4);

  const biggestRecentShifts = [...dimensions]
    .filter((d) => d.drift !== null && Math.abs(d.drift) >= 0.25)
    .sort((a, b) => Math.abs(b.drift!) - Math.abs(a.drift!))
    .slice(0, 3);

  const dimLabelMap = new Map(dims.map((d) => [d.key, d.shortLabel]));
  const timeline: TasteTimelinePoint[] = Array.from(monthBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, b]) => {
      const topDimensions = Object.entries(b.dimDen)
        .filter(([, den]) => den > 0)
        .map(([k, den]) => ({
          key: k,
          label: dimLabelMap.get(k) ?? k,
          value: Number(clampScore((b.dimNum[k] ?? 0) / den).toFixed(2)),
        }))
        .sort((a, b2) => Math.abs(b2.value) - Math.abs(a.value))
        .slice(0, 3);
      return {
        month,
        eventCount: b.eventCount,
        positiveCount: b.positiveCount,
        negativeCount: b.negativeCount,
        topDimensions,
      };
    });

  return {
    domain,
    modelVersion: ENGINE_MODEL_VERSION,
    generatedAt: now.toISOString(),
    totalSignalEvents,
    positiveSignals,
    negativeSignals,
    enduringHalfLifeDays: ENDURING_HALF_LIFE_DAYS,
    recentHalfLifeDays: RECENT_HALF_LIFE_DAYS,
    dimensions,
    strongestAffinities,
    biggestRecentShifts,
    timeline,
    transparencyNote:
      'Derived solely from your explicit ratings, likes, dislikes, watchlist saves and dismissals. Enduring taste decays slowly (180-day half-life); recent drift reflects the past 3 weeks. Temporary contextual choices never overwrite enduring taste.',
  };
}
