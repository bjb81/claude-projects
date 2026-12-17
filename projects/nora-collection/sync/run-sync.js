// Fetch the Nora Fleming store feed and update public/data/catalog.json.
// Run: node sync/run-sync.js   (GitHub Actions runs it daily)
// baseline is the date of the starting load; pieces first seen after it get the New badge in the app.
// NF_FEED_URL, NF_CATALOG_FILE and NF_EXTRA_FILE override the defaults; tests use them.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { mergeCatalog, parseExtraCsv } from './catalog-sync.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalogFile = process.env.NF_CATALOG_FILE || join(root, 'public/data/catalog.json');
const extraFile = process.env.NF_EXTRA_FILE || join(root, 'data/extra-items.csv');
const FEED = process.env.NF_FEED_URL || 'https://norafleming.com/products.json';

async function fetchAll() {
  const all = [];
  for (let page = 1; page <= 20; page++) {
    const res = await fetch(`${FEED}?limit=250&page=${page}`, { headers: { 'user-agent': 'my-minis-catalog-sync' } });
    if (!res.ok) throw new Error(`Store feed page ${page} returned HTTP ${res.status}`);
    const { products = [] } = await res.json();
    if (!products.length) break;
    all.push(...products);
  }
  return all;
}

async function main() {
  const existing = JSON.parse(await readFile(catalogFile, 'utf8').catch(() => '{"items":[]}'));
  const extras = parseExtraCsv(await readFile(extraFile, 'utf8').catch(() => ''));
  const products = await fetchAll();
  const today = new Date().toISOString().slice(0, 10);
  const items = mergeCatalog(existing.items, products, extras, today);
  const before = JSON.stringify(existing.items || []);
  if (before === JSON.stringify(items)) {
    console.log(`No catalog changes (${items.length} items).`);
    return;
  }
  await writeFile(catalogFile, JSON.stringify({ updated: today, baseline: existing.baseline || today, count: items.length, items }, null, 1) + '\n');
  const onSite = items.filter(i => i.onSite).length;
  console.log(`Catalog written: ${items.length} items, ${onSite} on the site, ${items.length - onSite} retired.`);
}

main().catch(err => { console.error(err.message); process.exit(1); });
