import fs from 'node:fs';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify';
import { z } from 'zod';
import {
  ENGINE_MODEL_VERSION,
  buildFocalGraph,
  buildResultsGraph,
  compareContentItems,
  computeEvolvingTasteProfile,
  computePercentilesForContent,
  deriveLibraryState,
  getDimensionsForDomain,
  recommendByPreferences,
  recommendFromReferences,
  type ContentDomain,
  type TasteEventType,
} from '@filmania/engine';
import type { LibraryRepository } from './db/repository.js';
import type { CatalogService } from './providers/catalog-service.js';
import type { MetadataProvider } from './providers/types.js';

const SESSION_COOKIE = 'filmania_sid';

export interface AppDependencies {
  catalog: CatalogService;
  repository: LibraryRepository;
  metadataProvider?: MetadataProvider;
  staticDir?: string;
  enableRateLimit?: boolean;
  /** Explicit CORS origin allowlist; empty defaults to same-origin only (prevents CWE-942). */
  allowedOrigins?: readonly string[];
  /** Enable when running behind a trusted reverse proxy so rate-limit uses real client IP. */
  trustProxy?: boolean;
}

const domainSchema = z.enum(['film', 'series']).default('film');

const preferenceDiscoverySchema = z.object({
  domain: domainSchema.optional(),
  preferences: z
    .array(
      z.object({
        key: z.string().min(1).max(64),
        enabled: z.boolean(),
        target: z.number().finite().min(-4).max(4),
        weight: z.number().finite().min(0).max(5).optional(),
      }),
    )
    .max(24),
  excludeIds: z.array(z.string().min(1).max(128)).max(500).optional(),
  excludeDismissed: z.boolean().optional(),
  excludeWatched: z.boolean().optional(),
  limit: z.number().int().min(1).max(60).optional(),
  contextId: z.string().min(1).max(128).optional(),
  contextStrength: z.number().min(0).max(1).optional(),
});

const referenceDiscoverySchema = z.object({
  domain: domainSchema.optional(),
  referenceIds: z.array(z.string().min(1).max(128)).min(1).max(10),
  strategy: z.enum(['mean-similarity', 'centroid', 'max-similarity']).optional(),
  excludeIds: z.array(z.string().min(1).max(128)).max(500).optional(),
  excludeDismissed: z.boolean().optional(),
  excludeWatched: z.boolean().optional(),
  limit: z.number().int().min(1).max(60).optional(),
});

const compareSchema = z.object({
  contentIds: z.array(z.string().min(1).max(128)).min(2).max(4),
});

const resultsGraphSchema = z.object({
  contentIds: z.array(z.string().min(1).max(128)).min(2).max(24),
  referenceIds: z.array(z.string().min(1).max(128)).max(10).optional(),
  minSimilarity: z.number().min(0.4).max(0.95).optional(),
});

const eventCreateSchema = z.object({
  contentId: z.string().min(1).max(128),
  eventType: z.enum([
    'watchlist_add',
    'watchlist_remove',
    'watched',
    'unwatched',
    'rated',
    'liked',
    'disliked',
    'reaction_clear',
    'dismissed',
    'undismissed',
  ]),
  value: z.number().finite().min(1).max(5).nullable().optional(),
  contextId: z.string().min(1).max(128).nullable().optional(),
  note: z.string().max(400).nullable().optional(),
});

const collectionCreateSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional(),
});

const collectionItemSchema = z.object({
  contentId: z.string().min(1).max(128),
});

const savedDiscoverySchema = z.object({
  title: z.string().trim().min(1).max(120),
  mode: z.enum(['preferences', 'references']),
  domain: domainSchema,
  payload: z.record(z.string(), z.unknown()),
});

const contextCreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  description: z.string().trim().max(240).optional(),
  targets: z.record(z.string(), z.number().finite().min(-4).max(4)),
});

function sendError(
  reply: FastifyReply,
  status: number,
  code: string,
  message: string,
  details?: unknown,
) {
  return reply.code(status).send({ error: { code, message, ...(details ? { details } : {}) } });
}

export async function createApp(deps: AppDependencies): Promise<FastifyInstance> {
  const app = Fastify({ logger: false, trustProxy: deps.trustProxy ?? false });
  const allowedOriginSet = new Set((deps.allowedOrigins ?? []).map((o) => o.trim()).filter(Boolean));

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https://image.tmdb.org'],
        connectSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  });

  // Strict CORS: never reflect untrusted origins with credentials (remediates CWE-942)
  await app.register(cors, {
    origin: allowedOriginSet.size > 0 ? Array.from(allowedOriginSet) : false,
    credentials: allowedOriginSet.size > 0,
  });

  await app.register(cookie);

  if (deps.enableRateLimit !== false) {
    await app.register(rateLimit, {
      max: 240,
      timeWindow: '1 minute',
    });
  }

  // Defense-in-depth CSRF protection on state-changing personal library/taste routes
  app.addHook('preHandler', async (req, reply) => {
    if (!req.url.startsWith('/api/v1/me')) return;
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return;

    const fetchSite = req.headers['sec-fetch-site'];
    if (typeof fetchSite === 'string' && fetchSite === 'cross-site') {
      return sendError(reply, 403, 'CSRF_BLOCKED', 'Cross-site state-changing request rejected.');
    }

    const origin = req.headers.origin;
    if (typeof origin === 'string' && origin.length > 0) {
      const host = req.headers.host;
      const sameOriginHttp = host ? `http://${host}` : '';
      const sameOriginHttps = host ? `https://${host}` : '';
      const isTrusted =
        origin === sameOriginHttp || origin === sameOriginHttps || allowedOriginSet.has(origin);
      if (!isTrusted) {
        return sendError(reply, 403, 'CSRF_BLOCKED', 'Untrusted request origin rejected.');
      }
    }
  });

  function resolveOrCreateUser(req: FastifyRequest, reply: FastifyReply): string {
    const rawCookie = req.cookies[SESSION_COOKIE];
    if (rawCookie) {
      const resolved = deps.repository.resolveSession(rawCookie);
      if (resolved) return resolved.userId;
    }
    const created = deps.repository.createSession();
    reply.setCookie(SESSION_COOKIE, created.rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 180,
    });
    return created.userId;
  }

  function resolveExistingUser(req: FastifyRequest): string | null {
    const rawCookie = req.cookies[SESSION_COOKIE];
    if (!rawCookie) return null;
    return deps.repository.resolveSession(rawCookie)?.userId ?? null;
  }

  function computeUserExclusions(
    userId: string | null,
    excludeDismissed?: boolean,
    excludeWatched?: boolean,
  ): string[] {
    if (!userId || (!excludeDismissed && !excludeWatched)) return [];
    const state = deriveLibraryState(deps.repository.listEvents(userId));
    const ids: string[] = [];
    for (const item of state) {
      if (excludeDismissed && item.dismissed) ids.push(item.contentId);
      if (excludeWatched && item.watched) ids.push(item.contentId);
    }
    return ids;
  }

  // Health & provenance status
  app.get('/api/health', async () => {
    const filmCat = deps.catalog.getDomain('film');
    const seriesCat = deps.catalog.getDomain('series');
    return {
      status: 'ok',
      modelVersion: ENGINE_MODEL_VERSION,
      domains: {
        film: {
          count: filmCat.items.length,
          totalAvailableRemote: filmCat.totalAvailableRemote,
          provenance: filmCat.provenance,
        },
        series: {
          count: seriesCat.items.length,
          totalAvailableRemote: seriesCat.totalAvailableRemote,
          provenance: seriesCat.provenance,
        },
      },
      metadataEnrichment: {
        tmdbConfigured: deps.metadataProvider?.configured ?? false,
      },
    };
  });

  // Dimensions + catalogue distribution histograms
  app.get('/api/v1/dimensions', async (req, reply) => {
    const parsed = domainSchema.safeParse((req.query as { domain?: string }).domain);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid domain parameter (expected film or series).');
    }
    const domain: ContentDomain = parsed.data;
    const cat = deps.catalog.getDomain(domain);
    return {
      domain,
      modelVersion: ENGINE_MODEL_VERSION,
      provenance: cat.provenance,
      catalogueCount: cat.items.length,
      dimensions: getDimensionsForDomain(domain),
      histograms: cat.histograms,
    };
  });

  // Search content
  app.get('/api/v1/content/search', async (req, reply) => {
    const qObj = req.query as { q?: string; type?: string; limit?: string };
    const domainParsed = domainSchema.safeParse(qObj.type ?? 'film');
    if (!domainParsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid content type.');
    }
    const limit = Math.max(1, Math.min(50, Number(qObj.limit ?? 20) || 20));
    const query = (qObj.q ?? '').slice(0, 120);
    const results = deps.catalog.search(query, domainParsed.data, limit);
    const cat = deps.catalog.getDomain(domainParsed.data);
    return {
      domain: domainParsed.data,
      query,
      count: results.length,
      provenance: cat.provenance,
      items: results,
    };
  });

  // Content detail
  app.get('/api/v1/content/:contentId', async (req, reply) => {
    const { contentId } = req.params as { contentId: string };
    const item = deps.catalog.getById(contentId);
    if (!item) {
      return sendError(reply, 404, 'NOT_FOUND', `Content "${contentId}" not found.`);
    }
    const cat = deps.catalog.getDomain(item.domain);
    const percentiles = computePercentilesForContent(item, cat.items);
    const related = recommendFromReferences(
      cat.items,
      { domain: item.domain, referenceIds: [item.id], limit: 8 },
      cat.provenance.datasetVersion,
    );

    const enrichment =
      deps.metadataProvider?.configured && item.domain === 'film'
        ? await deps.metadataProvider.enrichFilm(item.displayTitle, item.releaseYear)
        : null;

    return {
      content: enrichment
        ? {
            ...item,
            synopsis: item.synopsis ?? enrichment.synopsis ?? undefined,
            posterUrl: enrichment.posterUrl ?? item.posterUrl,
            posterAttribution: enrichment.attribution,
          }
        : item,
      dimensions: getDimensionsForDomain(item.domain),
      percentiles,
      provenance: cat.provenance,
      related: related.results,
    };
  });

  // Mode A — Discover by preference
  app.post('/api/v1/discover/preferences', async (req, reply) => {
    const parsed = preferenceDiscoverySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid preference discovery payload.', parsed.error.flatten());
    }
    const data = parsed.data;
    const domain: ContentDomain = data.domain ?? 'film';
    const cat = deps.catalog.getDomain(domain);
    const userId = resolveExistingUser(req);

    const userExclusions = computeUserExclusions(userId, data.excludeDismissed, data.excludeWatched);
    const allExcludes = Array.from(new Set([...(data.excludeIds ?? []), ...userExclusions]));

    let contextBlend: { name: string; strength: number; targets: Record<string, number> } | undefined;
    if (data.contextId && userId) {
      const ctx = deps.repository.listContexts(userId).find((c) => c.id === data.contextId);
      if (ctx) {
        contextBlend = {
          name: ctx.name,
          strength: data.contextStrength ?? 0.45,
          targets: { ...ctx.targets },
        };
      }
    }

    const result = recommendByPreferences(
      cat.items,
      {
        domain,
        preferences: data.preferences,
        excludeIds: allExcludes,
        limit: data.limit ?? 20,
        contextBlend,
      },
      cat.provenance.datasetVersion,
    );

    return {
      ...result,
      provenance: cat.provenance,
    };
  });

  // Mode B — Discover from reference films
  app.post('/api/v1/discover/references', async (req, reply) => {
    const parsed = referenceDiscoverySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid reference discovery payload.', parsed.error.flatten());
    }
    const data = parsed.data;
    const domain: ContentDomain = data.domain ?? 'film';
    const cat = deps.catalog.getDomain(domain);
    const userId = resolveExistingUser(req);

    const userExclusions = computeUserExclusions(userId, data.excludeDismissed, data.excludeWatched);
    const allExcludes = Array.from(new Set([...(data.excludeIds ?? []), ...userExclusions]));

    const result = recommendFromReferences(
      cat.items,
      {
        domain,
        referenceIds: data.referenceIds,
        strategy: data.strategy,
        excludeIds: allExcludes,
        limit: data.limit ?? 20,
      },
      cat.provenance.datasetVersion,
    );

    return {
      ...result,
      provenance: cat.provenance,
    };
  });

  // Graph neighborhood centered on one title
  app.get('/api/v1/graph/:contentId', async (req, reply) => {
    const { contentId } = req.params as { contentId: string };
    const qObj = req.query as { limit?: string; minCross?: string };
    const focal = deps.catalog.getById(contentId);
    if (!focal) {
      return sendError(reply, 404, 'NOT_FOUND', `Content "${contentId}" not found for graph.`);
    }
    const cat = deps.catalog.getDomain(focal.domain);
    const limit = Math.max(4, Math.min(28, Number(qObj.limit ?? 14) || 14));
    const minCross = Math.max(0.5, Math.min(0.95, Number(qObj.minCross ?? 0.78) || 0.78));

    const graph = buildFocalGraph(focal, cat.items, {
      limit,
      minCrossEdgeSimilarity: minCross,
      datasetVersion: cat.provenance.datasetVersion,
    });
    return {
      ...graph,
      provenance: cat.provenance,
    };
  });

  // Graph constellation from a discovery result list
  app.post('/api/v1/graph/from-results', async (req, reply) => {
    const parsed = resultsGraphSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid results graph payload.', parsed.error.flatten());
    }
    const records = parsed.data.contentIds
      .map((id) => deps.catalog.getById(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (records.length < 2) {
      return sendError(reply, 400, 'INSUFFICIENT_DATA', 'At least two valid catalogue titles are required.');
    }
    const domain = records[0]!.domain;
    const sameDomain = records.filter((r) => r.domain === domain);
    const cat = deps.catalog.getDomain(domain);
    const graph = buildResultsGraph(sameDomain, parsed.data.referenceIds ?? [], {
      minSimilarity: parsed.data.minSimilarity ?? 0.65,
      datasetVersion: cat.provenance.datasetVersion,
    });
    return {
      ...graph,
      provenance: cat.provenance,
    };
  });

  // Compare 2–4 films
  app.post('/api/v1/compare', async (req, reply) => {
    const parsed = compareSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Provide 2 to 4 content IDs to compare.', parsed.error.flatten());
    }
    const records = parsed.data.contentIds
      .map((id) => deps.catalog.getById(id))
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (records.length < 2) {
      return sendError(reply, 404, 'NOT_FOUND', 'At least two requested titles must exist in the catalogue.');
    }
    const firstDomain = records[0]!.domain;
    if (records.some((r) => r.domain !== firstDomain)) {
      return sendError(reply, 400, 'DOMAIN_MISMATCH', 'Cannot compare films and television series on mismatched dimensions.');
    }
    const comparison = compareContentItems(records);
    const cat = deps.catalog.getDomain(firstDomain);
    return {
      ...comparison,
      provenance: cat.provenance,
    };
  });

  // === Personal Library, Collections, Saved Discoveries, Taste Profile ===

  app.get('/api/v1/me/library', async (req, reply) => {
    const userId = resolveOrCreateUser(req, reply);
    const events = deps.repository.listEvents(userId);
    const derived = deriveLibraryState(events).map((item) => ({
      ...item,
      content: deps.catalog.getById(item.contentId) ?? null,
    }));
    const collections = deps.repository.listCollections(userId).map((c) => ({
      ...c,
      items: c.itemIds.map((id) => deps.catalog.getById(id)).filter(Boolean),
    }));
    const savedDiscoveries = deps.repository.listSavedDiscoveries(userId);

    return {
      userId,
      items: derived,
      events: events.slice(0, 200),
      collections,
      savedDiscoveries,
    };
  });

  app.post('/api/v1/me/library/events', async (req, reply) => {
    const parsed = eventCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid library event payload.', parsed.error.flatten());
    }
    const userId = resolveOrCreateUser(req, reply);
    const target = deps.catalog.getById(parsed.data.contentId);
    if (!target) {
      return sendError(reply, 404, 'NOT_FOUND', `Content "${parsed.data.contentId}" does not exist.`);
    }
    if (parsed.data.eventType === 'rated' && (parsed.data.value === null || parsed.data.value === undefined)) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Rating events require a numeric value between 1 and 5.');
    }

    const event = deps.repository.addEvent(userId, {
      contentId: parsed.data.contentId,
      eventType: parsed.data.eventType as TasteEventType,
      value: parsed.data.value ?? null,
      contextId: parsed.data.contextId ?? null,
      note: parsed.data.note ?? null,
    });
    const derived = deriveLibraryState(deps.repository.listEvents(userId)).find(
      (i) => i.contentId === parsed.data.contentId,
    );

    return reply.code(201).send({
      event,
      itemState: derived ?? null,
    });
  });

  app.delete('/api/v1/me/library/events/:eventId', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) {
      return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required to delete personal events.');
    }
    const { eventId } = req.params as { eventId: string };
    const deleted = deps.repository.deleteEvent(userId, eventId);
    if (!deleted) {
      return sendError(reply, 404, 'NOT_FOUND', 'Event not found in your library.');
    }
    return { deleted: true, eventId };
  });

  // Collections
  app.get('/api/v1/me/collections', async (req, reply) => {
    const userId = resolveOrCreateUser(req, reply);
    return { collections: deps.repository.listCollections(userId) };
  });

  app.post('/api/v1/me/collections', async (req, reply) => {
    const parsed = collectionCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Collection name is required.', parsed.error.flatten());
    }
    const userId = resolveOrCreateUser(req, reply);
    const created = deps.repository.createCollection(userId, parsed.data.name, parsed.data.description);
    return reply.code(201).send({ collection: created });
  });

  app.patch('/api/v1/me/collections/:collectionId', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    const parsed = collectionCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid collection update.', parsed.error.flatten());
    }
    const { collectionId } = req.params as { collectionId: string };
    const updated = deps.repository.renameCollection(userId, collectionId, parsed.data.name, parsed.data.description);
    if (!updated) return sendError(reply, 404, 'NOT_FOUND', 'Collection not found.');
    return { collection: updated };
  });

  app.delete('/api/v1/me/collections/:collectionId', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    const { collectionId } = req.params as { collectionId: string };
    const ok = deps.repository.deleteCollection(userId, collectionId);
    if (!ok) return sendError(reply, 404, 'NOT_FOUND', 'Collection not found.');
    return { deleted: true, collectionId };
  });

  app.post('/api/v1/me/collections/:collectionId/items', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    const parsed = collectionItemSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'contentId is required.');
    }
    if (!deps.catalog.getById(parsed.data.contentId)) {
      return sendError(reply, 404, 'NOT_FOUND', 'Content ID does not exist.');
    }
    const { collectionId } = req.params as { collectionId: string };
    const ok = deps.repository.addCollectionItem(userId, collectionId, parsed.data.contentId);
    if (!ok) return sendError(reply, 404, 'NOT_FOUND', 'Collection not found.');
    return reply.code(201).send({ added: true, collectionId, contentId: parsed.data.contentId });
  });

  app.delete('/api/v1/me/collections/:collectionId/items/:contentId', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    const { collectionId, contentId } = req.params as { collectionId: string; contentId: string };
    const ok = deps.repository.removeCollectionItem(userId, collectionId, contentId);
    if (!ok) return sendError(reply, 404, 'NOT_FOUND', 'Collection or item not found.');
    return { removed: true, collectionId, contentId };
  });

  // Saved discoveries
  app.get('/api/v1/me/discoveries', async (req, reply) => {
    const userId = resolveOrCreateUser(req, reply);
    return { savedDiscoveries: deps.repository.listSavedDiscoveries(userId) };
  });

  app.post('/api/v1/me/discoveries', async (req, reply) => {
    const parsed = savedDiscoverySchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid saved discovery payload.', parsed.error.flatten());
    }
    const userId = resolveOrCreateUser(req, reply);
    const created = deps.repository.createSavedDiscovery(userId, parsed.data);
    return reply.code(201).send({ savedDiscovery: created });
  });

  app.delete('/api/v1/me/discoveries/:discoveryId', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    const { discoveryId } = req.params as { discoveryId: string };
    const ok = deps.repository.deleteSavedDiscovery(userId, discoveryId);
    if (!ok) return sendError(reply, 404, 'NOT_FOUND', 'Saved discovery not found.');
    return { deleted: true, discoveryId };
  });

  // Evolving Taste Profile & Saved Viewing Contexts
  app.get('/api/v1/me/taste', async (req, reply) => {
    const domainParsed = domainSchema.safeParse((req.query as { domain?: string }).domain);
    if (!domainParsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid domain parameter.');
    }
    const userId = resolveOrCreateUser(req, reply);
    const domain = domainParsed.data;
    const cat = deps.catalog.getDomain(domain);
    const events = deps.repository.listEvents(userId);
    const profile = computeEvolvingTasteProfile(events, cat.byId, domain);
    const contexts = deps.repository.listContexts(userId);
    const enrichedEvents = events.slice(0, 60).map((ev) => ({
      ...ev,
      contentTitle: deps.catalog.getById(ev.contentId)?.displayTitle ?? ev.contentId,
    }));

    return {
      profile,
      contexts,
      recentEvents: enrichedEvents,
    };
  });

  app.post('/api/v1/me/contexts', async (req, reply) => {
    const parsed = contextCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendError(reply, 400, 'VALIDATION_ERROR', 'Invalid viewing context payload.', parsed.error.flatten());
    }
    const userId = resolveOrCreateUser(req, reply);
    const ctx = deps.repository.createContext(userId, parsed.data);
    return reply.code(201).send({ context: ctx });
  });

  app.delete('/api/v1/me/contexts/:contextId', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    const { contextId } = req.params as { contextId: string };
    const ok = deps.repository.deleteContext(userId, contextId);
    if (!ok) return sendError(reply, 404, 'NOT_FOUND', 'Viewing context not found.');
    return { deleted: true, contextId };
  });

  // Privacy controls: Export & Delete all personal data
  app.get('/api/v1/me/export', async (req, reply) => {
    const userId = resolveOrCreateUser(req, reply);
    return deps.repository.exportUserData(userId);
  });

  app.delete('/api/v1/me/data', async (req, reply) => {
    const userId = resolveExistingUser(req);
    if (!userId) return sendError(reply, 401, 'UNAUTHORIZED', 'Active session required.');
    deps.repository.deleteAllUserData(userId);
    return { cleared: true };
  });

  // Optional static SPA hosting for built frontend
  if (deps.staticDir && fs.existsSync(deps.staticDir)) {
    await app.register(fastifyStatic, {
      root: deps.staticDir,
      prefix: '/',
    });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith('/api/')) {
        return sendError(reply, 404, 'NOT_FOUND', `Route ${req.method} ${req.url} not found.`);
      }
      return reply.sendFile('index.html', deps.staticDir!);
    });
  } else {
    app.setNotFoundHandler((req, reply) => {
      return sendError(reply, 404, 'NOT_FOUND', `Route ${req.method} ${req.url} not found.`);
    });
  }

  return app;
}
