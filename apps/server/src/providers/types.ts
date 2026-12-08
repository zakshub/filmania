import type { ContentDomain, ContentRecord, DataProvenance } from '@filmania/engine';

export interface CatalogSnapshot {
  readonly domain: ContentDomain;
  readonly provenance: DataProvenance;
  readonly totalAvailableRemote: number | null;
  readonly items: readonly ContentRecord[];
}

export interface CatalogProvider {
  readonly name: string;
  load(domain: ContentDomain): Promise<CatalogSnapshot>;
}

export interface MetadataEnrichment {
  readonly synopsis: string | null;
  readonly runtimeMinutes: number | null;
  readonly posterUrl: string | null;
  readonly attribution: string;
  readonly provider: string;
  readonly retrievedAt: string;
}

export interface MetadataProvider {
  readonly name: string;
  readonly configured: boolean;
  enrichFilm(title: string, releaseYear: number | null): Promise<MetadataEnrichment | null>;
}
