// Pure helpers for a Have list kept as a file (for example data/suzy-have.json):
// match its rows to catalog items, and write SQL that loads the matched rows into one account.

/** Lower case ASCII words only, with any "St. Jude ..." tail removed, for loose name matching. */
export function normName(text) {
  return String(text || '').normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase()
    .replace(/\bst\.? ?jude\b.*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Fill itemId and match on rows that have no match yet. Rows already matched are kept,
 * so hand checked matches survive. A row with an item number matches only by that number;
 * a row without one matches by name ("name - description" uses the part before " - ")
 * when exactly one catalog item has that name.
 */
export function matchHaveList(rows, catalogItems) {
  const ids = new Set(catalogItems.map(i => i.id));
  const byName = new Map();
  for (const item of catalogItems) {
    const key = normName(item.name);
    byName.set(key, [...(byName.get(key) || []), item.id]);
  }
  return rows.map(row => {
    if (row.itemId && ids.has(row.itemId)) return row;
    let itemId = null; let match = 'none';
    if (row.code) {
      if (ids.has(row.code)) { itemId = row.code; match = 'code'; }
    } else {
      const found = byName.get(normName(String(row.name).split(' - ')[0])) || byName.get(normName(row.name)) || [];
      if (found.length === 1) { itemId = found[0]; match = 'name'; }
    }
    return { ...row, itemId, match };
  });
}

const quote = text => `'${String(text).replace(/'/g, "''")}'`;

/** SQL for the Supabase SQL Editor that marks every matched row Have (or Want) for one account. */
export function haveListSql(rows, owner, status = 'have') {
  if (!['have', 'want'].includes(status)) throw new Error(`status must be have or want, not ${status}`);
  const label = status === 'have' ? 'Have' : 'Want';
  const ids = [...new Set(rows.filter(r => r.itemId).map(r => r.itemId))].sort();
  if (!ids.length) throw new Error('No rows are matched to the catalog, so there is nothing to load.');
  return [
    `-- Load ${owner}'s ${label} list into her account: ${ids.length} catalog items.`,
    '-- Written by: npm run have-list -- sql (do not edit by hand; rerun after the catalog changes).',
    '-- 1. She creates her account in the app first.',
    "-- 2. Replace PUT-HER-EMAIL-HERE below with the email she signs in with.",
    '-- 3. Paste the whole file into Supabase: SQL Editor, New query, Run.',
    `-- Safe to run more than once. It adds ${label} marks and never changes a mark she already set.`,
    "with who as (select id from public.profiles where email = lower(trim('PUT-HER-EMAIL-HERE'))),",
    'items (item_id) as (values',
    ids.map(id => `  (${quote(id)})`).join(',\n'),
    ')',
    'insert into public.collection (user_id, item_id, status)',
    `select who.id, items.item_id, '${status}' from who cross join items`,
    'on conflict (user_id, item_id) do nothing;',
    '',
    `-- Check: this should show her count of ${label} marks. No row means the email did not match an account.`,
    `select p.email, count(c.item_id) as ${status}_marks from public.profiles p`,
    `left join public.collection c on c.user_id = p.id and c.status = '${status}'`,
    "where p.email = lower(trim('PUT-HER-EMAIL-HERE')) group by p.email;",
    ''
  ].join('\n');
}

/**
 * SQL that loads a list for someone who may not have an account yet. The marks wait in
 * pending_marks under her email and move into her collection when she signs up (see
 * handle_new_user in setup.sql). If she already has an account they are added at once.
 * The email is left as a placeholder so it never sits in this public repository.
 */
export function pendingListSql(rows, owner, status = 'have') {
  if (!['have', 'want'].includes(status)) throw new Error(`status must be have or want, not ${status}`);
  const label = status === 'have' ? 'Have' : 'Want';
  const ids = [...new Set(rows.filter(r => r.itemId).map(r => r.itemId))].sort();
  if (!ids.length) throw new Error('No rows are matched to the catalog, so there is nothing to load.');
  return [
    `-- Load ${owner}'s ${label} list before she has an account: ${ids.length} catalog items.`,
    '-- Written by: npm run have-list -- pending (do not edit by hand; rerun after the catalog changes).',
    "-- 1. Replace PUT-HER-EMAIL-HERE below everywhere it appears with the email she will sign up with.",
    '-- 2. Paste the whole file into Supabase: SQL Editor, New query, Run.',
    '-- The marks wait until she signs up with that email, then show as her own.',
    `-- If she already has an account, they are added now. Safe to run more than once; never changes a mark she set.`,
    "with who as (select lower(trim('PUT-HER-EMAIL-HERE')) as email),",
    'items (item_id) as (values',
    ids.map(id => `  (${quote(id)})`).join(',\n'),
    '),',
    'waiting as (',
    '  insert into public.pending_marks (email, item_id, status)',
    `  select who.email, items.item_id, '${status}' from who cross join items`,
    '  where not exists (select 1 from public.profiles p where p.email = who.email)',
    '  on conflict (email, item_id) do nothing returning 1',
    ')',
    'insert into public.collection (user_id, item_id, status)',
    `select p.id, items.item_id, '${status}' from who join public.profiles p on p.email = who.email cross join items`,
    'on conflict (user_id, item_id) do nothing;',
    '',
    `-- Check: marks waiting for the email, and marks already in an account with that email.`,
    "select (select count(*) from public.pending_marks where email = lower(trim('PUT-HER-EMAIL-HERE'))) as waiting,",
    `  (select count(*) from public.collection c join public.profiles p on p.id = c.user_id where p.email = lower(trim('PUT-HER-EMAIL-HERE')) and c.status = '${status}') as in_account;`,
    ''
  ].join('\n');
}
