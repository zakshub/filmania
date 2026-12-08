import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { SqliteLibraryRepository } from './db/repository.js';
import { CatalogService, type DataMode } from './providers/catalog-service.js';
import { TmdbMetadataAdapter } from './providers/tmdb.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');

const port = Number(process.env.PORT ?? 4100);
const host = process.env.HOST ?? '127.0.0.1';
const dataMode = (process.env.FILMANIA_DATA_MODE ?? 'auto') as DataMode;
const rawDbPath = process.env.FILMANIA_DB_PATH ?? 'data/filmania.sqlite';
const dbPath = rawDbPath === ':memory:' ? ':memory:' : path.resolve(repoRoot, rawDbPath);
const filmSnapshotPath = path.resolve(
  repoRoot,
  process.env.FILMANIA_SNAPSHOT_PATH ?? 'data/cache/moviedive-snapshot.json',
);
const seriesSnapshotPath = path.resolve(
  repoRoot,
  process.env.FILMANIA_SERIES_SNAPSHOT_PATH ?? 'data/cache/showdive-snapshot.json',
);
const staticDir = path.resolve(repoRoot, 'apps/web/dist');

async function main() {
  const catalog = await CatalogService.create({
    mode: dataMode,
    filmSnapshotPath,
    seriesSnapshotPath,
  });
  const repository = new SqliteLibraryRepository(dbPath);
  const metadataProvider = new TmdbMetadataAdapter(process.env.TMDB_API_KEY);

  const allowedOrigins = (process.env.FILMANIA_CORS_ORIGIN ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const trustProxy = process.env.FILMANIA_TRUST_PROXY === 'true' || process.env.FILMANIA_TRUST_PROXY === '1';

  const app = await createApp({
    catalog,
    repository,
    metadataProvider,
    staticDir,
    allowedOrigins,
    trustProxy,
  });

  const filmCat = catalog.getDomain('film');
  const seriesCat = catalog.getDomain('series');

  await app.listen({ port, host });
  console.log(
    `FILMANIA API listening on http://${host}:${port} | films=${filmCat.items.length} (${filmCat.provenance.provider}) | series=${seriesCat.items.length} (${seriesCat.provenance.provider})`,
  );

  const shutdown = async () => {
    await app.close();
    repository.close();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start FILMANIA server:', err);
  process.exit(1);
});
