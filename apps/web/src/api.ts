import type {
  AggregationStrategy,
  ContentDomain,
  ContentRecord,
  DataProvenance,
  DerivedLibraryItem,
  DimensionDefinition,
  DimensionHistogram,
  DimensionPreferenceInput,
  DiscoveryResponse,
  EvolvingTasteProfile,
  FilmComparisonResult,
  GraphNeighborhood,
  RecommendationItem,
  SavedContextProfile,
  TasteEvent,
  TasteEventType,
} from '@filmania/engine';

export interface HealthResponse {
  status: string;
  modelVersion: string;
  domains: Record<
    ContentDomain,
    {
      count: number;
      totalAvailableRemote: number | null;
      provenance: DataProvenance;
    }
  >;
  metadataEnrichment: { tmdbConfigured: boolean };
}

export interface DimensionsResponse {
  domain: ContentDomain;
  modelVersion: string;
  provenance: DataProvenance;
  catalogueCount: number;
  dimensions: DimensionDefinition[];
  histograms: DimensionHistogram[];
}

export interface SearchResponse {
  domain: ContentDomain;
  query: string;
  count: number;
  provenance: DataProvenance;
  items: ContentRecord[];
}

export interface ContentDetailResponse {
  content: ContentRecord;
  dimensions: DimensionDefinition[];
  percentiles: Record<string, number | null>;
  provenance: DataProvenance;
  related: RecommendationItem[];
}

export interface CollectionDto {
  id: string;
  userId: string;
  name: string;
  description: string;
  itemIds: string[];
  items?: ContentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedDiscoveryDto {
  id: string;
  userId: string;
  title: string;
  mode: 'preferences' | 'references';
  domain: ContentDomain;
  payload: Record<string, unknown>;
  createdAt: string;
}

export interface LibraryResponse {
  userId: string;
  items: (DerivedLibraryItem & { content: ContentRecord | null })[];
  events: TasteEvent[];
  collections: CollectionDto[];
  savedDiscoveries: SavedDiscoveryDto[];
}

export interface TasteResponse {
  profile: EvolvingTasteProfile;
  contexts: SavedContextProfile[];
  recentEvents: (TasteEvent & { contentTitle: string })[];
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let code = 'HTTP_ERROR';
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: { code?: string; message?: string } };
      if (errBody?.error?.code) code = errBody.error.code;
      if (errBody?.error?.message) message = errBody.error.message;
    } catch {
      // ignore parse failure
    }
    throw new ApiError(res.status, code, message);
  }

  return (await res.json()) as T;
}

export const api = {
  health: () => requestJson<HealthResponse>('/api/health'),

  dimensions: (domain: ContentDomain = 'film') =>
    requestJson<DimensionsResponse>(`/api/v1/dimensions?domain=${domain}`),

  search: (q: string, domain: ContentDomain = 'film', limit = 16) =>
    requestJson<SearchResponse>(
      `/api/v1/content/search?q=${encodeURIComponent(q)}&type=${domain}&limit=${limit}`,
    ),

  contentDetail: (contentId: string) =>
    requestJson<ContentDetailResponse>(`/api/v1/content/${encodeURIComponent(contentId)}`),

  discoverByPreferences: (payload: {
    domain: ContentDomain;
    preferences: DimensionPreferenceInput[];
    excludeDismissed?: boolean;
    excludeWatched?: boolean;
    limit?: number;
    contextId?: string;
    contextStrength?: number;
  }) =>
    requestJson<DiscoveryResponse & { provenance: DataProvenance }>('/api/v1/discover/preferences', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  discoverFromReferences: (payload: {
    domain: ContentDomain;
    referenceIds: string[];
    strategy: AggregationStrategy;
    excludeDismissed?: boolean;
    excludeWatched?: boolean;
    limit?: number;
  }) =>
    requestJson<DiscoveryResponse & { provenance: DataProvenance }>('/api/v1/discover/references', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  graphNeighborhood: (contentId: string, limit = 14, minCross = 0.78) =>
    requestJson<GraphNeighborhood & { provenance: DataProvenance }>(
      `/api/v1/graph/${encodeURIComponent(contentId)}?limit=${limit}&minCross=${minCross}`,
    ),

  graphFromResults: (contentIds: string[], referenceIds?: string[], minSimilarity = 0.68) =>
    requestJson<GraphNeighborhood & { provenance: DataProvenance }>('/api/v1/graph/from-results', {
      method: 'POST',
      body: JSON.stringify({ contentIds, referenceIds, minSimilarity }),
    }),

  compare: (contentIds: string[]) =>
    requestJson<FilmComparisonResult & { provenance: DataProvenance }>('/api/v1/compare', {
      method: 'POST',
      body: JSON.stringify({ contentIds }),
    }),

  getLibrary: () => requestJson<LibraryResponse>('/api/v1/me/library'),

  recordEvent: (payload: {
    contentId: string;
    eventType: TasteEventType;
    value?: number | null;
    contextId?: string | null;
    note?: string | null;
  }) =>
    requestJson<{ event: TasteEvent; itemState: DerivedLibraryItem | null }>(
      '/api/v1/me/library/events',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),

  deleteEvent: (eventId: string) =>
    requestJson<{ deleted: boolean }>(`/api/v1/me/library/events/${encodeURIComponent(eventId)}`, {
      method: 'DELETE',
    }),

  createCollection: (name: string, description = '') =>
    requestJson<{ collection: CollectionDto }>('/api/v1/me/collections', {
      method: 'POST',
      body: JSON.stringify({ name, description }),
    }),

  renameCollection: (collectionId: string, name: string, description?: string) =>
    requestJson<{ collection: CollectionDto }>(
      `/api/v1/me/collections/${encodeURIComponent(collectionId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ name, description }),
      },
    ),

  deleteCollection: (collectionId: string) =>
    requestJson<{ deleted: boolean }>(`/api/v1/me/collections/${encodeURIComponent(collectionId)}`, {
      method: 'DELETE',
    }),

  addCollectionItem: (collectionId: string, contentId: string) =>
    requestJson<{ added: boolean }>(
      `/api/v1/me/collections/${encodeURIComponent(collectionId)}/items`,
      {
        method: 'POST',
        body: JSON.stringify({ contentId }),
      },
    ),

  removeCollectionItem: (collectionId: string, contentId: string) =>
    requestJson<{ removed: boolean }>(
      `/api/v1/me/collections/${encodeURIComponent(collectionId)}/items/${encodeURIComponent(contentId)}`,
      { method: 'DELETE' },
    ),

  saveDiscovery: (payload: {
    title: string;
    mode: 'preferences' | 'references';
    domain: ContentDomain;
    payload: Record<string, unknown>;
  }) =>
    requestJson<{ savedDiscovery: SavedDiscoveryDto }>('/api/v1/me/discoveries', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteDiscovery: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/v1/me/discoveries/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getTaste: (domain: ContentDomain = 'film') =>
    requestJson<TasteResponse>(`/api/v1/me/taste?domain=${domain}`),

  createContext: (payload: { name: string; description?: string; targets: Record<string, number> }) =>
    requestJson<{ context: SavedContextProfile }>('/api/v1/me/contexts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteContext: (id: string) =>
    requestJson<{ deleted: boolean }>(`/api/v1/me/contexts/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  exportData: () => requestJson<Record<string, unknown>>('/api/v1/me/export'),

  deleteAllData: () => requestJson<{ cleared: boolean }>('/api/v1/me/data', { method: 'DELETE' }),
};
