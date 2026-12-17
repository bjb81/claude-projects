import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haveListSql } from '../../sync/have-list.js';

test('a Want list writes Want marks', () => {
  const sql = haveListSql([{ itemId: 'A158' }, { itemId: null }], 'Suzy', 'want');
  assert.match(sql, /Load Suzy's Want list into her account: 1 catalog items/);
  assert.match(sql, /'want' from who cross join items/);
  assert.doesNotMatch(sql, /'have'/);
});

test('an unknown status is refused', () => {
  assert.throws(() => haveListSql([{ itemId: 'A158' }], 'Suzy', 'maybe'), /have or want/);
});
