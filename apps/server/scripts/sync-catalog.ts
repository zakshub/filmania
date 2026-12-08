import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { syncMooreMetricsSnapshot } from '../src/providers/mooremetrics.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');

function parseArgs(): { domain: 'film' | 'series'; maxItems: number } {
  const args = process.argv.slice(2);
  let domain: 'film' | 'series' = 'film';
  let maxItems = 2500;

  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--domain' && args[i + 1]) {
      domain = args[i + 1] === 'series' ? 'series' : 'film';
      i++;
    } else if (a === '--max' && args[i + 1]) {
      maxItems = Math.max(50, Math.min(20000, Number(args[i + 1]) || 2500));
      i++;
    } else if (a === '--full') {
      maxItems = 20000;
    }
  }
  return { domain, maxItems };
}

async function main() {
  const { domain, maxItems } = parseArgs();
  const filename = domain === 'series' ? 'showdive-snapshot.json' : 'moviedive-snapshot.json';
  const outputPath = path.resolve(repoRoot, 'data/cache', filename);

  console.log(
    `Syncing ${domain} snapshot (up to ${maxItems} records) via official MooreMetrics Dive API -> ${outputPath} (gitignored)...`,
  );
  const snapshot = await syncMooreMetricsSnapshot({
    domain,
    maxItems,
    outputPath,
    pageSize: 500,
    delayMs: 1250,
  });
  console.log(
    `Synced ${snapshot.items.length} / ${snapshot.totalAvailableRemote ?? '?'} ${domain} records (${snapshot.provenance.datasetVersion}).`,
  );
}

main().catch((err) => {
  console.error('Catalog sync failed:', err);
  process.exit(1);
});
