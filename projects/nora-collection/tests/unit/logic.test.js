import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNew, markNew, todayIso, countMarks, filterItems, formatDate, isValidEmail, nextStatus, normalizeEmail, thumbUrl } from '../../public/logic.js';

const items = [
  { id: 'A1', sku: 'A1', name: 'twinkle tree', category: 'mini', tags: ['christmas'] },
  { id: 'A2', sku: 'A2', name: 'pumpkin spice', category: 'mini', tags: ['fall'] },
  { id: 'K9', sku: 'K9', name: 'square platter', category: 'base', tags: ['stoneware'] }
];

test('AC3 search matches name, item number, and tags, all words required', () => {
  assert.deepEqual(filterItems(items, { query: 'TREE' }).map(i => i.id), ['A1']);
  assert.deepEqual(filterItems(items, { query: 'k9' }).map(i => i.id), ['K9']);
  assert.deepEqual(filterItems(items, { query: 'fall' }).map(i => i.id), ['A2']);
  assert.deepEqual(filterItems(items, { query: 'pumpkin tree' }), []);
  assert.equal(filterItems(items, { query: '  ' }).length, 3);
});

test('AC4 type and status filters', () => {
  const marks = { A1: 'have', K9: 'want' };
  assert.deepEqual(filterItems(items, { category: 'base' }, marks).map(i => i.id), ['K9']);
  assert.deepEqual(filterItems(items, { status: 'have' }, marks).map(i => i.id), ['A1']);
  assert.deepEqual(filterItems(items, { status: 'none' }, marks).map(i => i.id), ['A2']);
  assert.deepEqual(filterItems(items, { category: 'mini', status: 'want' }, marks), []);
});

test('AC5 tapping the active status clears it, the other switches', () => {
  assert.equal(nextStatus(null, 'have'), 'have');
  assert.equal(nextStatus('have', 'have'), null);
  assert.equal(nextStatus('have', 'want'), 'want');
});

test('AC7 counts ignore marks for items no longer in the catalog', () => {
  assert.deepEqual(countMarks({ A1: 'have', A2: 'want', ZZ: 'have' }, items), { have: 1, want: 1 });
  assert.deepEqual(countMarks({}), { have: 0, want: 0 });
});

test('AC9 email checks', () => {
  assert.equal(normalizeEmail('  Amy@Example.COM '), 'amy@example.com');
  assert.ok(isValidEmail('amy@example.com'));
  for (const bad of ['amy', 'amy@', '@example.com', 'amy@example', 'a b@example.com', '']) assert.ok(!isValidEmail(bad), bad);
});

test('photo links and dates', () => {
  assert.equal(thumbUrl('https://cdn.shopify.com/s/x.jpg?v=1'), 'https://cdn.shopify.com/s/x.jpg?v=1&width=320');
  assert.equal(thumbUrl('https://cdn.shopify.com/s/x.jpg', 200), 'https://cdn.shopify.com/s/x.jpg?width=200');
  assert.equal(thumbUrl('https://example.com/a.jpg'), 'https://example.com/a.jpg');
  assert.equal(thumbUrl(null), null);
  assert.equal(formatDate('2026-12-16'), 'December 16, 2026');
  assert.equal(formatDate(null), 'not yet');
});

test('AC20 New means first seen after the baseline and within 30 days', () => {
  const item = d => ({ id: 'X', firstSeen: d });
  assert.equal(isNew(item('2026-12-21'), '2026-12-17', '2026-12-28'), true);
  assert.equal(isNew(item('2026-12-21'), '2026-12-17', '2027-01-20'), true);
  assert.equal(isNew(item('2026-12-21'), '2026-12-17', '2027-01-21'), false);
  assert.equal(isNew(item('2026-12-17'), '2026-12-17', '2026-12-18'), false, 'starting load is never New');
  assert.equal(isNew(item(null), '2026-12-17', '2026-12-18'), false, 'retired extras are never New');
  assert.equal(isNew(item('2026-12-21'), undefined, '2026-12-28'), false, 'no baseline, no badges');
  const items = markNew([item('2026-12-21'), { id: 'Y', firstSeen: '2026-12-17' }], '2026-12-17', '2026-12-22');
  assert.deepEqual(filterItems(items, { status: 'new' }).map(i => i.id), ['X']);
  assert.equal(todayIso(new Date(2026, 11, 5, 23, 30)), '2026-12-05');
});
