import type { MetadataEnrichment, MetadataProvider } from './types.js';

/**
 * Optional TMDB metadata & poster enrichment adapter.
 * Activated ONLY when TMDB_API_KEY is supplied via environment variable.
 * Always preserves mandatory TMDB attribution notice and never fabricates posters.
 */
export class TmdbMetadataAdapter implements MetadataProvider {
  readonly name = 'TMDB';
  readonly configured: boolean;
  private readonly apiKey: string | undefined;
  private readonly cache = new Map<string, MetadataEnrichment | null>();

  constructor(apiKey?: string) {
    this.apiKey = apiKey?.trim() || undefined;
    this.configured = Boolean(this.apiKey);
  }

  async enrichFilm(title: string, releaseYear: number | null): Promise<MetadataEnrichment | null> {
    if (!this.apiKey) return null;
    const cacheKey = `${title.toLowerCase()}::${releaseYear ?? ''}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey) ?? null;
    }

    const params = new URLSearchParams({
      query: title,
      include_adult: 'false',
    });
    if (releaseYear) params.set('year', String(releaseYear));

    try {
      const res = await fetch(`https://api.themoviedb.org/3/search/movie?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          Accept: 'application/json',
        },
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        results?: { overview?: string; poster_path?: string | null }[];
      };
      const first = data.results?.[0];
      if (!first) {
        this.cache.set(cacheKey, null);
        return null;
      }
      const enrichment: MetadataEnrichment = {
        synopsis: first.overview || null,
        runtimeMinutes: null,
        posterUrl: first.poster_path ? `https://image.tmdb.org/t/p/w342${first.poster_path}` : null,
        attribution: 'This product uses the TMDB API but is not endorsed or certified by TMDB.',
        provider: 'TMDB',
        retrievedAt: new Date().toISOString(),
      };
      this.cache.set(cacheKey, enrichment);
      return enrichment;
    } catch {
      return null;
    }
  }
}
