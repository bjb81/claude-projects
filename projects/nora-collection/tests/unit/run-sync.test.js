// End to end check of sync/run-sync.js against a local stand-in for the store feed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../sync/run-sync.js', import.meta.url));
const products = [
  { title: 'cheery cherries', handle: 'cheery-cherries', tags: ['minis', 'season_summer'], variants: [{ sku: 'A453', price: '18.00' }], images: [{ src: 'https://cdn.shopify.com/a453.jpg' }] },
  { title: 'pinstripes cracker tray', handle: 'cracker-tray', tags: ['stoneware'], variants: [{ sku: 'R7', price: '42.00' }], images: [] }
];

function serveFeed() {
  const server = createServer((req, res) => {
    const page = Number(new URL(req.url, 'http://x').searchParams.get('page'));
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ products: page === 1 ? products : [] }));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

function runSync(env) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, [script], { env: { ...process.env, ...env } }, (err, stdout, stderr) =>
      err ? reject(new Error(stderr || err.message)) : resolve(stdout));
  });
}

test('AC12 run-sync adds store items, keeps retired items, and is a no-op on the second run', async () => {
  const server = await serveFeed();
  const dir = await mkdtemp(join(tmpdir(), 'nora-sync-'));
  const catalogFile = join(dir, 'catalog.json');
  const extraFile = join(dir, 'extra.csv');
  await writeFile(catalogFile, JSON.stringify({ updated: null, count: 1, items: [
    { id: 'x:ole', sku: null, name: 'Ole!', category: 'mini', image: null, url: null, price: null, tags: [], firstSeen: null, onSite: false }
  ] }));
  await writeFile(extraFile, 'sku,id,name,category,image,variants\nA03,,Frosty Pal,mini,,A03a NF Stamp\n');
  const env = { NF_FEED_URL: `http://127.0.0.1:${server.address().port}/products.json`, NF_CATALOG_FILE: catalogFile, NF_EXTRA_FILE: extraFile };
  try {
    const first = await runSync(env);
    assert.match(first, /4 items, 2 on the site, 2 retired/);
    const cat = JSON.parse(await readFile(catalogFile, 'utf8'));
    const byId = Object.fromEntries(cat.items.map(i => [i.id, i]));
    assert.equal(cat.count, 4);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(cat.baseline), 'first run sets the baseline');
    assert.equal(byId.A453.onSite, true);
    assert.equal(byId.R7.category, 'base');
    assert.equal(byId['x:ole'].onSite, false);
    assert.equal(byId.A03.variants, 'A03a NF Stamp');
    assert.match(await runSync(env), /No catalog changes/);
  } finally {
    server.close();
  }
});

test('AC20 run-sync keeps an existing baseline', async () => {
  const server = await serveFeed();
  const dir = await mkdtemp(join(tmpdir(), 'nora-sync-'));
  const catalogFile = join(dir, 'catalog.json');
  const extraFile = join(dir, 'extra.csv');
  await writeFile(catalogFile, JSON.stringify({ updated: '2026-12-17', baseline: '2026-12-17', count: 0, items: [] }));
  await writeFile(extraFile, 'sku,name,category,image\n');
  const env = { NF_FEED_URL: `http://127.0.0.1:${server.address().port}/products.json`, NF_CATALOG_FILE: catalogFile, NF_EXTRA_FILE: extraFile };
  try {
    await runSync(env);
    const cat = JSON.parse(await readFile(catalogFile, 'utf8'));
    assert.equal(cat.baseline, '2026-12-17');
  } finally {
    server.close();
  }
});
