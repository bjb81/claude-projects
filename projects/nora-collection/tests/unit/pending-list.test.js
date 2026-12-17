import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pendingListSql } from '../../sync/have-list.js';

test('a list for someone with no account waits in pending_marks under a placeholder email', () => {
  const sql = pendingListSql([{ itemId: 'A20' }, { itemId: 'A20' }, { itemId: null }], 'Cindy');
  assert.match(sql, /Load Cindy's Have list before she has an account: 1 catalog items/);
  assert.match(sql, /insert into public\.pending_marks/);
  assert.match(sql, /insert into public\.collection/);
  assert.match(sql, /PUT-HER-EMAIL-HERE/);
  assert.doesNotMatch(sql, /@/);
});

test('an empty or unknown list is refused', () => {
  assert.throws(() => pendingListSql([{ itemId: null }], 'Cindy'), /nothing to load/);
  assert.throws(() => pendingListSql([{ itemId: 'A20' }], 'Cindy', 'maybe'), /have or want/);
});

test("Cindy's Have and Want lists are fully matched, do not overlap, and keep no email address", () => {
  const read = f => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
  const ids = new Set(JSON.parse(read('public/data/catalog.json')).items.map(i => i.id));
  const marked = new Set();
  for (const name of ['cindy-have', 'cindy-want']) {
    const list = JSON.parse(read(`data/${name}.json`));
    assert.equal(list.items.length, list.count);
    for (const row of list.items) {
      assert.ok(ids.has(row.itemId), `${row.name} is not in the catalog`);
      assert.ok(!marked.has(row.itemId), `${row.name} is on both lists`);
      marked.add(row.itemId);
    }
    assert.doesNotMatch(read(`data/${name}.json`) + read(`supabase/import-${name}.sql`), /@/);
  }
});
