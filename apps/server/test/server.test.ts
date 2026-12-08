import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createApp } from '../src/app.js';
import { SqliteLibraryRepository } from '../src/db/repository.js';
import { CatalogService } from '../src/providers/catalog-service.js';
import { normalizeMooreMetricsItem, parseTitleAndYear } from '../src/providers/mooremetrics.js';

describe('FILMANIA Server API & Isolation Integration Tests', () => {
  let app: FastifyInstance;
  let repo: SqliteLibraryRepository;

  beforeAll(async () => {
    const catalog = await CatalogService.create({
      mode: 'synthetic',
      filmSnapshotPath: '/nonexistent/film.json',
      seriesSnapshotPath: '/nonexistent/series.json',
    });
    repo = new SqliteLibraryRepository(':memory:');
    app = await createApp({ catalog, repository: repo, enableRateLimit: false });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
    repo.close();
  });

  it('returns health with explicit synthetic provenance disclosure', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.status).toBe('ok');
    expect(body.domains.film.provenance.synthetic).toBe(true);
    expect(body.domains.film.count).toBeGreaterThanOrEqual(25);
    expect(body.domains.series.count).toBeGreaterThanOrEqual(5);
  });

  it('serves 12 verified film dimensions with 16-bin histograms and separate 12 series dimensions', async () => {
    const filmRes = await app.inject({ method: 'GET', url: '/api/v1/dimensions?domain=film' });
    expect(filmRes.statusCode).toBe(200);
    const filmBody = filmRes.json();
    expect(filmBody.dimensions).toHaveLength(12);
    expect(filmBody.histograms).toHaveLength(12);
    expect(filmBody.histograms[0].bins).toHaveLength(16);

    const tvRes = await app.inject({ method: 'GET', url: '/api/v1/dimensions?domain=series' });
    expect(tvRes.statusCode).toBe(200);
    expect(tvRes.json().dimensions).toHaveLength(12);
    expect(tvRes.json().dimensions[0].key).toBe('critical_acclaim');
  });

  it('supports search, Mode A preferences, Mode B references, graph, and multi-film comparison', async () => {
    const searchRes = await app.inject({ method: 'GET', url: '/api/v1/content/search?q=orbital&type=film' });
    expect(searchRes.statusCode).toBe(200);
    expect(searchRes.json().items[0].id).toBe('syn-film-01');

    const prefRes = await app.inject({
      method: 'POST',
      url: '/api/v1/discover/preferences',
      payload: {
        preferences: [
          { key: 'scifi', enabled: true, target: 3.5, weight: 2 },
          { key: 'intellectual', enabled: true, target: 3.3, weight: 2 },
        ],
        limit: 5,
      },
    });
    expect(prefRes.statusCode).toBe(200);
    const prefBody = prefRes.json();
    expect(prefBody.results[0].content.id).toBe('syn-film-01');
    expect(prefBody.results[0].explanation.matchedDimensions.length).toBeGreaterThan(0);

    const refRes = await app.inject({
      method: 'POST',
      url: '/api/v1/discover/references',
      payload: {
        referenceIds: ['syn-film-01'],
        strategy: 'mean-similarity',
        limit: 5,
      },
    });
    expect(refRes.statusCode).toBe(200);
    const refBody = refRes.json();
    expect(refBody.results[0].content.id).toBe('syn-film-02');

    const graphRes = await app.inject({ method: 'GET', url: '/api/v1/graph/syn-film-01?limit=8' });
    expect(graphRes.statusCode).toBe(200);
    const graphBody = graphRes.json();
    expect(graphBody.focalId).toBe('syn-film-01');
    expect(graphBody.nodes).toHaveLength(9);
    expect(graphBody.edges.length).toBeGreaterThanOrEqual(8);

    const cmpRes = await app.inject({
      method: 'POST',
      url: '/api/v1/compare',
      payload: { contentIds: ['syn-film-01', 'syn-film-12', 'syn-film-29'] },
    });
    expect(cmpRes.statusCode).toBe(200);
    expect(cmpRes.json().dimensions).toHaveLength(12);
    expect(cmpRes.json().biggestContrasts.length).toBeGreaterThan(0);
  });

  it('rejects cross-domain comparison and invalid payloads cleanly', async () => {
    const cross = await app.inject({
      method: 'POST',
      url: '/api/v1/compare',
      payload: { contentIds: ['syn-film-01', 'syn-series-01'] },
    });
    expect(cross.statusCode).toBe(400);
    expect(cross.json().error.code).toBe('DOMAIN_MISMATCH');

    const bad = await app.inject({
      method: 'POST',
      url: '/api/v1/discover/preferences',
      payload: { preferences: [{ key: 'scifi', enabled: true, target: 99 }] },
    });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces strict cross-user isolation on personal library, collections, taste, and deletion', async () => {
    // User A creates event & collection
    const evA = await app.inject({
      method: 'POST',
      url: '/api/v1/me/library/events',
      payload: { contentId: 'syn-film-01', eventType: 'liked' },
    });
    expect(evA.statusCode).toBe(201);
    const cookieA = evA.headers['set-cookie'] as string;
    expect(cookieA).toContain('filmania_sid=');
    expect(cookieA).toContain('HttpOnly');
    const sidA = cookieA.split(';')[0]!;
    const eventIdA = evA.json().event.id as string;

    const colA = await app.inject({
      method: 'POST',
      url: '/api/v1/me/collections',
      headers: { cookie: sidA },
      payload: { name: 'Late Night Sci-Fi', description: 'Slow burn favorites' },
    });
    expect(colA.statusCode).toBe(201);
    const colIdA = colA.json().collection.id as string;

    // User B gets a separate session
    const libB = await app.inject({ method: 'GET', url: '/api/v1/me/library' });
    const sidB = (libB.headers['set-cookie'] as string).split(';')[0]!;
    expect(libB.json().items).toHaveLength(0);
    expect(libB.json().collections).toHaveLength(0);

    // User B MUST NOT be able to delete User A's event or modify/delete User A's collection
    const delEventByB = await app.inject({
      method: 'DELETE',
      url: `/api/v1/me/library/events/${eventIdA}`,
      headers: { cookie: sidB },
    });
    expect(delEventByB.statusCode).toBe(404);

    const addItemByB = await app.inject({
      method: 'POST',
      url: `/api/v1/me/collections/${colIdA}/items`,
      headers: { cookie: sidB },
      payload: { contentId: 'syn-film-02' },
    });
    expect(addItemByB.statusCode).toBe(404);

    // User A sees their taste profile, exports JSON, and deletes all data cleanly
    const tasteA = await app.inject({
      method: 'GET',
      url: '/api/v1/me/taste',
      headers: { cookie: sidA },
    });
    expect(tasteA.statusCode).toBe(200);
    expect(tasteA.json().profile.positiveSignals).toBe(1);

    const expA = await app.inject({
      method: 'GET',
      url: '/api/v1/me/export',
      headers: { cookie: sidA },
    });
    expect(expA.statusCode).toBe(200);
    expect(expA.json().events).toHaveLength(1);

    const clearA = await app.inject({
      method: 'DELETE',
      url: '/api/v1/me/data',
      headers: { cookie: sidA },
    });
    expect(clearA.statusCode).toBe(200);

    const libAAfter = await app.inject({
      method: 'GET',
      url: '/api/v1/me/library',
      headers: { cookie: sidA },
    });
    expect(libAAfter.json().items).toHaveLength(0);
  });

  it('normalizes MooreMetrics provider records accurately including remake version strings', () => {
    expect(parseTitleAndYear('The Man Who Knew Too Much (1956)')).toEqual({
      canonicalTitle: 'The Man Who Knew Too Much (1956)',
      displayTitle: 'The Man Who Knew Too Much',
      releaseYear: 1956,
    });
    expect(parseTitleAndYear('Suspiria (2018 version)')).toEqual({
      canonicalTitle: 'Suspiria (2018 version)',
      displayTitle: 'Suspiria',
      releaseYear: 2018,
    });
    const norm = normalizeMooreMetricsItem(
      {
        id: 'The.Godfather',
        name: 'The Godfather',
        display_name: 'The Godfather',
        website: 'https://en.wikipedia.org/wiki/The_Godfather',
        characteristics: { scifi: -3.5, intellectual: 2.1, romance: null },
      },
      'film',
      'mooremetrics-moviedive-2026-12-08',
    );
    expect(norm.id).toBe('film:The.Godfather');
    expect(norm.scores['scifi']).toBe(-3.5);
    expect(norm.scores['romance']).toBeNull();
    expect(norm.scores['music_focus']).toBeNull();
    expect(norm.provenance.synthetic).toBe(false);
  });

  it('blocks untrusted cross-origin credentialed requests, CSRF mutations, and expired sessions', async () => {
    // 1. CORS must NOT reflect untrusted origins with credentials
    const corsProbe = await app.inject({
      method: 'GET',
      url: '/api/v1/me/export',
      headers: { origin: 'https://evil.example' },
    });
    expect(corsProbe.headers['access-control-allow-origin']).toBeUndefined();
    expect(corsProbe.headers['access-control-allow-credentials']).toBeUndefined();

    // 2. CSRF guard rejects cross-site mutations on /api/v1/me/*
    const csrfSite = await app.inject({
      method: 'POST',
      url: '/api/v1/me/library/events',
      headers: { 'sec-fetch-site': 'cross-site' },
      payload: { contentId: 'syn-film-01', eventType: 'liked' },
    });
    expect(csrfSite.statusCode).toBe(403);
    expect(csrfSite.json().error.code).toBe('CSRF_BLOCKED');

    const csrfOrigin = await app.inject({
      method: 'POST',
      url: '/api/v1/me/collections',
      headers: { host: 'filmania.app', origin: 'https://evil.example' },
      payload: { name: 'Injected' },
    });
    expect(csrfOrigin.statusCode).toBe(403);
    expect(csrfOrigin.json().error.code).toBe('CSRF_BLOCKED');

    // 3. Server-side session expiry rejects replayed expired cookies
    const expired = repo.createSession(-1000);
    expect(repo.resolveSession(expired.rawToken)).toBeNull();
    const expiredDel = await app.inject({
      method: 'DELETE',
      url: '/api/v1/me/data',
      headers: { cookie: `filmania_sid=${expired.rawToken}` },
    });
    expect(expiredDel.statusCode).toBe(401);
  });
});
