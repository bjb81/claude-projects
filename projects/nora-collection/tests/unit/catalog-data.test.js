// Checks on the real data files, so a bad sync or a hand edit is caught before publishing.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseExtraCsv } from '../../sync/catalog-sync.js';

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const catalog = JSON.parse(read('public/data/catalog.json'));
const extras = parseExtraCsv(read('data/extra-items.csv'));
const suzy = JSON.parse(read('data/suzy-have.json'));

test('AC2 catalog.json has unique ids, names, valid types, and a correct count', () => {
  const ids = catalog.items.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate ids');
  assert.equal(catalog.count, catalog.items.length);
  for (const item of catalog.items) {
    assert.ok(item.name, `${item.id} has no name`);
    assert.ok(['mini', 'base', 'other'].includes(item.category), `${item.id} has type ${item.category}`);
  }
});

test('AC12 every retired piece in extra-items.csv is in the catalog, once', () => {
  const ids = extras.map(i => i.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate ids in extra-items.csv');
  const inCatalog = new Set(catalog.items.map(i => i.id));
  assert.deepEqual(ids.filter(id => !inCatalog.has(id)), []);
});

test("AC16 every matched row of Suzy's list points to a catalog item", () => {
  const inCatalog = new Set(catalog.items.map(i => i.id));
  assert.equal(suzy.count, suzy.items.length);
  assert.deepEqual(suzy.items.filter(r => r.itemId && !inCatalog.has(r.itemId)).map(r => r.itemId), []);
  for (const row of suzy.items) assert.ok(['code', 'name', 'checked', 'none'].includes(row.match));
});
