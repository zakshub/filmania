import {
  computeDimensionHistograms,
  type ContentDomain,
  type ContentRecord,
  type DataProvenance,
  type DimensionHistogram,
} from '@filmania/engine';
import { MooreMetricsSnapshotProvider } from './mooremetrics.js';
import { SyntheticFixtureProvider } from './synthetic.js';
import type { CatalogSnapshot } from './types.js';

export type DataMode = 'auto' | 'snapshot' | 'synthetic';

export interface DomainCatalog {
  readonly domain: ContentDomain;
  readonly provenance: DataProvenance;
  readonly totalAvailableRemote: number | null;
  readonly items: readonly ContentRecord[];
  readonly byId: ReadonlyMap<string, ContentRecord>;
  readonly histograms: readonly DimensionHistogram[];
  readonly searchIndex: readonly { id: string; haystack: string; titleLower: string }[];
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDomainCatalog(snapshot: CatalogSnapshot): DomainCatalog {
  const byId = new Map<string, ContentRecord>();
  const searchIndex: { id: string; haystack: string; titleLower: string }[] = [];

  for (const item of snapshot.items) {
    byId.set(item.id, item);
    const titleLower = normalizeSearchText(item.displayTitle);
    const haystack = normalizeSearchText(
      `${item.canonicalTitle} ${item.displayTitle} ${item.releaseYear ?? ''} ${item.subtitle ?? ''}`,
    );
    searchIndex.push({ id: item.id, haystack, titleLower });
  }

  return {
    domain: snapshot.domain,
    provenance: snapshot.provenance,
    totalAvailableRemote: snapshot.totalAvailableRemote,
    items: snapshot.items,
    byId,
    histograms: computeDimensionHistograms(snapshot.items, snapshot.domain, 16),
    searchIndex,
  };
}

export class CatalogService {
  private readonly domains = new Map<ContentDomain, DomainCatalog>();

  static async create(options: {
    mode: DataMode;
    filmSnapshotPath: string;
    seriesSnapshotPath: string;
  }): Promise<CatalogService> {
    const service = new CatalogService();
    const snapshotProvider = new MooreMetricsSnapshotProvider(
      options.filmSnapshotPath,
      options.seriesSnapshotPath,
    );
    const syntheticProvider = new SyntheticFixtureProvider();

    for (const domain of ['film', 'series'] as const) {
      let snapshot: CatalogSnapshot;
      if (options.mode === 'synthetic') {
        snapshot = await syntheticProvider.load(domain);
      } else if (options.mode === 'snapshot') {
        snapshot = await snapshotProvider.load(domain);
      } else {
        try {
          snapshot = await snapshotProvider.load(domain);
        } catch {
          snapshot = await syntheticProvider.load(domain);
        }
      }
      service.domains.set(domain, buildDomainCatalog(snapshot));
    }

    return service;
  }

  getDomain(domain: ContentDomain): DomainCatalog {
    const cat = this.domains.get(domain);
    if (!cat) {
      throw new Error(`Unsupported catalog domain: ${domain}`);
    }
    return cat;
  }

  getById(id: string): ContentRecord | undefined {
    for (const cat of this.domains.values()) {
      const found = cat.byId.get(id);
      if (found) return found;
    }
    return undefined;
  }

  search(query: string, domain: ContentDomain = 'film', limit = 20): readonly ContentRecord[] {
    const cat = this.getDomain(domain);
    const clean = normalizeSearchText(query);
    const boundedLimit = Math.max(1, Math.min(50, limit));

    if (!clean) {
      return cat.items.slice(0, boundedLimit);
    }

    const terms = clean.split(' ').filter(Boolean);
    const scored: { item: ContentRecord; priority: number }[] = [];

    for (const entry of cat.searchIndex) {
      if (!terms.every((t) => entry.haystack.includes(t))) continue;
      const item = cat.byId.get(entry.id)!;
      let priority = 3;
      if (entry.titleLower === clean) priority = 0;
      else if (entry.titleLower.startsWith(clean)) priority = 1;
      else if (entry.titleLower.includes(clean)) priority = 2;
      scored.push({ item, priority });
    }

    scored.sort(
      (a, b) =>
        a.priority - b.priority ||
        a.item.displayTitle.length - b.item.displayTitle.length ||
        a.item.canonicalTitle.localeCompare(b.item.canonicalTitle),
    );
    return scored.slice(0, boundedLimit).map((s) => s.item);
  }
}
