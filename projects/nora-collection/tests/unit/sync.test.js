import { test } from 'node:test';
import assert from 'node:assert/strict';
import { categorize, mergeCatalog, normalizeProduct, parseExtraCsv, searchTags } from '../../sync/catalog-sync.js';

const product = (sku, title, tags = [], extra = {}) => ({
  title, handle: title.replace(/\W+/g, '-'), tags,
  variants: [{ sku, price: '18.00' }], images: [{ src: `https://cdn.shopify.com/${sku}.jpg` }], ...extra
});

test('AC12 categorize by item number, then tags', () => {
  assert.equal(categorize('A466', []), 'mini');
  assert.equal(categorize('K9', ['stoneware']), 'base');
  assert.equal(categorize('CR4', ['wood', 'wood-boards']), 'base');
  assert.equal(categorize('C9B', ['extra']), 'other');
  assert.equal(categorize(null, ['minis']), 'mini');
});

test('AC12 search tags drop colors and housekeeping tags', () => {
  assert.deepEqual(searchTags(['color_red', 'holiday_christmas', 'season_winter', 'missing-image', 'theme_kids', 'big-10']),
    ['big 10', 'christmas', 'kids', 'winter']);
});

test('AC12 normalize a store product', () => {
  const item = normalizeProduct(product(' a466 ', 'twinkle tree', ['holiday_christmas']));
  assert.equal(item.id, 'A466');
  assert.equal(item.category, 'mini');
  assert.equal(item.url, 'https://norafleming.com/products/twinkle-tree');
  assert.equal(item.image, 'https://cdn.shopify.com/ a466 .jpg');
  const noSku = normalizeProduct({ title: 'tidbit tray', handle: 'tidbit-tray', variants: [{}] });
  assert.equal(noSku.id, 'h:tidbit-tray');
  assert.equal(normalizeProduct({ handle: 'x' }), null);
});

test('AC12 gift cards and free store paperwork are left out', () => {
  assert.equal(normalizeProduct(product('GIFTCARD', 'gift card')), null);
  assert.equal(normalizeProduct(product('0MKMT', 'marketing material', [], { variants: [{ sku: '0MKMT', price: '0.00' }] })), null);
  assert.equal(normalizeProduct(product('NF10', 'gift box')).id, 'NF10');
});

test('AC12 merge adds new items, keeps firstSeen, marks missing items retired', () => {
  const week1 = mergeCatalog([], [product('A1', 'one'), product('A2', 'two')], [], '2026-12-01');
  assert.equal(week1.length, 2);
  assert.ok(week1.every(i => i.onSite && i.firstSeen === '2026-12-01'));
  const week2 = mergeCatalog(week1, [product('A2', 'two renamed'), product('A3', 'three')], [], '2026-12-08');
  const byId = Object.fromEntries(week2.map(i => [i.id, i]));
  assert.equal(byId.A1.onSite, false);
  assert.equal(byId.A1.firstSeen, '2026-12-01');
  assert.equal(byId.A2.firstSeen, '2026-12-01');
  assert.equal(byId.A2.name, 'two renamed');
  assert.equal(byId.A3.firstSeen, '2026-12-08');
  assert.deepEqual(week2.map(i => i.id), ['A3', 'A2', 'A1']);
});

test('AC12 merge brings in extra items without replacing store data', () => {
  const extras = parseExtraCsv('# note\nsku,name,category,image\nA93,"chicky baby, retired",,\nA1,wrong name,mini,https://x/a1.jpg\n,missing sku,,\n');
  assert.equal(extras.length, 2);
  assert.equal(extras[0].name, 'chicky baby, retired');
  assert.equal(extras[0].category, 'mini');
  const merged = mergeCatalog([], [product('A1', 'one', [], { images: [] })], extras, '2026-12-01');
  const byId = Object.fromEntries(merged.map(i => [i.id, i]));
  assert.equal(byId.A93.onSite, false);
  assert.equal(byId.A1.name, 'one');
  assert.equal(byId.A1.image, 'https://x/a1.jpg');
});

test('AC12 extra items take an id when there is no item number, and keep detail columns', () => {
  const csv = 'sku,id,name,category,image,description,season,variants,retail,resale,notes\n' +
    'A09,,O Tannenbaum,mini,,Christmas Tree,Christmas / Winter,"A09a NF Stamp; A09b Smooth",$17.00,,\n' +
    ',x:ole,Ole!,mini,,Sombrero,Cinco de Mayo,Retired,$17.00,,Class of 2026 Retirement\n' +
    ',,no code or id,mini,,,,,,,\n';
  const [tree, ole, ...rest] = parseExtraCsv(csv);
  assert.equal(rest.length, 0);
  assert.equal(tree.id, 'A09');
  assert.equal(tree.variants, 'A09a NF Stamp; A09b Smooth');
  assert.deepEqual(tree.tags, ['christmas', 'christmas tree', 'winter']);
  assert.equal(tree.resale, undefined);
  assert.equal(ole.id, 'x:ole');
  assert.equal(ole.sku, null);
  assert.equal(ole.notes, 'Class of 2026 Retirement');
});

test('AC12 extra items keep a safe page link and where their facts came from', () => {
  const csv = 'sku,id,name,category,image,url,source\n' +
    'A418,,Wrap It Up Green,mini,https://x/a418.jpg,https://shop.example/products/a418,"Brad\'s tracker; picture: a retailer listing"\n' +
    ',x:bad,Bad link,mini,,javascript:alert(1),\n';
  const [bow, bad] = parseExtraCsv(csv);
  assert.equal(bow.url, 'https://shop.example/products/a418');
  assert.equal(bow.source, "Brad's tracker; picture: a retailer listing");
  assert.equal(bad.url, null);
  assert.equal(bad.source, undefined);
});

test('AC12 merge refuses to run when the store returns nothing', () => {
  assert.throws(() => mergeCatalog([{ id: 'A1' }], [], [], '2026-12-01'), /no products/);
});

test('AC12 edits to a retired item in the extra items CSV reach the catalog', () => {
  const old = [
    { id: 'x:ole', sku: null, name: 'Ole', category: 'mini', image: null, url: null, price: null, tags: ['everyday'], firstSeen: null, onSite: false },
    { id: 'A5', sku: 'A5', name: 'store name', category: 'mini', image: 'https://x/a5.jpg', url: 'https://norafleming.com/products/a5', price: '17.00', tags: ['spring'], firstSeen: '2026-11-01', onSite: false }
  ];
  const extras = parseExtraCsv('sku,id,name,category,image,season,variants\n,x:ole,Ole!,mini,,Cinco de Mayo,Retired\nA5,,Shower Me,mini,,,A5a Smooth\n');
  const merged = mergeCatalog(old, [product('A9', 'nine')], extras, '2026-12-17');
  const byId = Object.fromEntries(merged.map(i => [i.id, i]));
  assert.equal(byId['x:ole'].name, 'Ole!');
  assert.deepEqual(byId['x:ole'].tags, ['cinco de mayo', 'everyday']);
  assert.equal(byId.A5.name, 'Shower Me');
  assert.equal(byId.A5.variants, 'A5a Smooth');
  assert.equal(byId.A5.url, 'https://norafleming.com/products/a5');
  assert.equal(byId.A5.image, 'https://x/a5.jpg');
  assert.equal(byId.A5.firstSeen, '2026-11-01');
  assert.equal(byId.A9.onSite, true);
});
