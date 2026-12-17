// Command line for sync/have-list.js.
//   npm run have-list -- match [list.json]   refresh itemId and match against public/data/catalog.json
//   npm run have-list -- sql [list.json]     write supabase/import-<list name>.sql (marks use the list's status: have or want)
//   npm run have-list -- pending [list.json] write supabase/import-<list name>.sql for someone with no account yet
import { readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { haveListSql, matchHaveList, pendingListSql } from './have-list.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [command, listArg = 'data/suzy-have.json'] = process.argv.slice(2);
const listFile = join(root, listArg);

async function main() {
  const doc = JSON.parse(await readFile(listFile, 'utf8'));
  if (command === 'match') {
    const catalog = JSON.parse(await readFile(join(root, 'public/data/catalog.json'), 'utf8'));
    doc.items = matchHaveList(doc.items, catalog.items);
    await writeFile(listFile, JSON.stringify(doc, null, 1) + '\n');
    const count = kind => doc.items.filter(i => i.match === kind).length;
    console.log(`${doc.items.length} rows: ${count('code')} by item number, ${count('name')} by name, ${count('none')} not in the catalog.`);
  } else if (command === 'sql' || command === 'pending') {
    const out = join(root, 'supabase', `import-${basename(listFile, '.json')}.sql`);
    const make = command === 'sql' ? haveListSql : pendingListSql;
    await writeFile(out, make(doc.items, doc.owner || 'the owner', doc.status || 'have'));
    console.log(`Wrote ${out}`);
  } else {
    throw new Error('Use: npm run have-list -- match|sql|pending [data/list.json]');
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
