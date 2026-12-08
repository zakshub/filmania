import fs from 'node:fs/promises';
import path from 'node:path';
import type { ContentDomain, ContentRecord, DataProvenance } from '@filmania/engine';
import { getDimensionsForDomain, isValidScore } from '@filmania/engine';
import type { CatalogProvider, CatalogSnapshot } from './types.js';

const MOOREMETRICS_BASE = 'https://www.mooremetrics.com/wp-json/mooremetrics/v1';
const MOOREMETRICS_TERMS_URL = 'https://www.mooremetrics.com/terms/';

interface RawMooreMetricsItem {
  id: string;
  name: string;
  display_name?: string;
  subtitle?: string;
  website?: string | null;
  characteristics?: Record<string, number | null>;
}

interface RawMooreMetricsItemsResponse {
  domain: string;
  total: number;
  limit: number;
  offset: number;
  items: RawMooreMetricsItem[];
}

const YEAR_SUFFIX_RE = /\s*\((\d{4})(?:\s+(?:version|film))?\)\s*$/i;

export function parseTitleAndYear(name: string, displayName?: string): {
  canonicalTitle: string;
  displayTitle: string;
  releaseYear: number | null;
} {
  const canonical = name.trim();
  const baseDisplay = (displayName?.trim() || canonical).trim();
  const match = YEAR_SUFFIX_RE.exec(canonical) ?? YEAR_SUFFIX_RE.exec(baseDisplay);
  const year = match ? Number(match[1]) : null;
  const cleanDisplay = year ? baseDisplay.replace(YEAR_SUFFIX_RE, '').trim() : baseDisplay;
  return {
    canonicalTitle: canonical,
    displayTitle: cleanDisplay || canonical,
    releaseYear: year && year >= 1880 && year <= 2035 ? year : null,
  };
}

export function normalizeMooreMetricsItem(
  raw: RawMooreMetricsItem,
  domain: ContentDomain,
  datasetVersion: string,
): ContentRecord {
  const dims = getDimensionsForDomain(domain);
  const { canonicalTitle, displayTitle, releaseYear } = parseTitleAndYear(raw.name, raw.display_name);
  const scores: Record<string, number | null> = {};
  for (const dim of dims) {
    const val = raw.characteristics?.[dim.key];
    scores[dim.key] = isValidScore(val) ? Number(val.toFixed(2)) : null;
  }

  return {
    id: `${domain}:${raw.id}`,
    kind: domain,
    domain,
    canonicalTitle,
    displayTitle,
    releaseYear,
    subtitle: raw.subtitle || (releaseYear ? String(releaseYear) : ''),
    posterUrl: null,
    posterAttribution: null,
    externalIds: {
      mooremetrics: raw.id,
      wikipediaUrl: raw.website ?? undefined,
    },
    scores,
    provenance: {
      provider: 'MooreMetrics Dive API',
      datasetVersion,
      synthetic: false,
    },
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface SyncOptions {
  domain: ContentDomain;
  maxItems: number;
  outputPath: string;
  pageSize?: number;
  delayMs?: number;
}

/**
 * Politely fetches a paginated snapshot from the official public MooreMetrics Dive API v2.0.0
 * (/domains/{domain}/items requires no key; documented limit ~60 req/min).
 * Writes to a gitignored local cache path — NEVER commit snapshots to git.
 */
export async function syncMooreMetricsSnapshot(options: SyncOptions): Promise<CatalogSnapshot> {
  const remoteDomain = options.domain === 'series' ? 'showdive' : 'moviedive';
  const pageSize = Math.min(500, Math.max(50, options.pageSize ?? 500));
  const delayMs = Math.max(1100, options.delayMs ?? 1250);
  const retrievedAt = new Date().toISOString();
  const datasetVersion = `mooremetrics-${remoteDomain}-${retrievedAt.slice(0, 10)}`;

  const items: ContentRecord[] = [];
  let offset = 0;
  let totalRemote: number | null = null;

  while (items.length < options.maxItems) {
    const remaining = options.maxItems - items.length;
    const reqLimit = Math.min(pageSize, remaining);
    const url = `${MOOREMETRICS_BASE}/domains/${remoteDomain}/items?limit=${reqLimit}&offset=${offset}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'FILMANIA-CatalogSync/0.1 (respectful rate-limited client)',
      },
    });

    if (res.status === 429 || res.status === 503) {
      const retryAfterSec = Number(res.headers.get('retry-after') ?? '5');
      await sleep(Math.min(30, Math.max(2, retryAfterSec)) * 1000);
      continue;
    }
    if (!res.ok) {
      throw new Error(`MooreMetrics API error ${res.status} on ${url}`);
    }

    const payload = (await res.json()) as RawMooreMetricsItemsResponse;
    totalRemote = payload.total;
    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      break;
    }

    for (const raw of payload.items) {
      items.push(normalizeMooreMetricsItem(raw, options.domain, datasetVersion));
    }

    offset += payload.items.length;
    if (offset >= payload.total || payload.items.length < reqLimit) {
      break;
    }
    await sleep(delayMs);
  }

  const provenance: DataProvenance = {
    provider: 'MooreMetrics Dive API v2.0.0',
    datasetVersion,
    retrievedAt,
    sourceUrl: `${MOOREMETRICS_BASE}/domains/${remoteDomain}/items`,
    termsUrl: MOOREMETRICS_TERMS_URL,
    synthetic: false,
    attribution:
      'Dimension scores retrieved via the official MooreMetrics Dive API (https://www.mooremetrics.com/api-docs/). Production/commercial reuse requires written permission under MooreMetrics Terms.',
    estimateDisclosure:
      'Dimension scores are model-generated estimates (range -4 to +4; 0 is not the catalogue mean), not editorial film reviews.',
  };

  const snapshot: CatalogSnapshot = {
    domain: options.domain,
    provenance,
    totalAvailableRemote: totalRemote,
    items,
  };

  await fs.mkdir(path.dirname(options.outputPath), { recursive: true });
  await fs.writeFile(options.outputPath, JSON.stringify(snapshot), 'utf8');
  return snapshot;
}

export class MooreMetricsSnapshotProvider implements CatalogProvider {
  readonly name = 'MooreMetricsSnapshotProvider';
  private readonly filmSnapshotPath: string;
  private readonly seriesSnapshotPath: string;

  constructor(filmSnapshotPath: string, seriesSnapshotPath: string) {
    this.filmSnapshotPath = filmSnapshotPath;
    this.seriesSnapshotPath = seriesSnapshotPath;
  }

  async load(domain: ContentDomain): Promise<CatalogSnapshot> {
    const filePath = domain === 'series' ? this.seriesSnapshotPath : this.filmSnapshotPath;
    const text = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(text) as CatalogSnapshot;
    if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
      throw new Error(`Snapshot at ${filePath} is empty or invalid.`);
    }
    return parsed;
  }
}
