import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haveListSql, matchHaveList, normName } from '../../sync/have-list.js';

const catalog = [
  { id: 'A14', name: 'Have a Ball' }, { id: 'x:ole', name: 'Ole!' }, { id: 'A453', name: 'cheery cherries' },
  { id: 'x:wrap-red', name: 'Wrap It Up' }, { id: 'x:wrap-green', name: 'Wrap It Up' }
];

test('AC16 names match loosely: case, accents, punctuation and St. Jude tails', () => {
  assert.equal(normName('¡Olé!'), 'ole');
  assert.equal(normName("Color Me Happy - St Jude"), 'color me happy');
  assert.equal(normName('color me happy - St. Jude mini #9'), 'color me happy');
});

test('AC16 Have list rows match by item number first, then by a unique name', () => {
  const rows = [
    { code: 'A453', name: 'cheery cherries - cherries' },
    { code: 'A172', name: 'have a ball' },
    { code: null, name: 'have a ball - beach ball' },
    { code: null, name: '¡olé! - sombrero' },
    { code: null, name: 'wrap it up! - red bow' },
    { code: null, name: 'x:ole kept', itemId: 'x:ole', match: 'name' }
  ];
  const out = matchHaveList(rows, catalog);
  assert.deepEqual(out.map(r => [r.itemId, r.match]), [
    ['A453', 'code'], [null, 'none'], ['A14', 'name'], ['x:ole', 'name'], [null, 'none'], ['x:ole', 'name']
  ]);
});

test('AC16 import SQL lists each matched item once, quotes safely, and refuses an empty list', () => {
  const sql = haveListSql([{ itemId: 'A14' }, { itemId: 'A14' }, { itemId: "x:it's" }, { itemId: null }], 'Suzy');
  assert.match(sql, /2 catalog items/);
  assert.match(sql, /\('A14'\),\n {2}\('x:it''s'\)\n\)/);
  assert.match(sql, /on conflict \(user_id, item_id\) do nothing;/);
  assert.throws(() => haveListSql([{ itemId: null }], 'Suzy'), /nothing to load/);
});
