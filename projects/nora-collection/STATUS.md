# Status: paused 2026-12-17 (evening)

Next session: pull the branch first (`git pull origin claude/nora-collection`). All work is on branch `claude/nora-collection`; nothing is merged to `main`, so nothing is published yet.

## Done

| Area | What | Where |
|---|---|---|
| Design | 16 acceptance criteria (AC15 and AC16 added 2026-12-17) | `DESIGN.md` |
| App | Catalog, Have and Want, My lists, Friends by email, account, Home Screen icon. Retired pieces now have a closed Details section (theme, season, original price, resale value, variants, notes). | `public/` |
| Catalog sync | Reads norafleming.com/products.json, keeps retired items, merges `data/extra-items.csv`. Edits to a retired piece in the CSV now reach the catalog on the next sync. Feed and file paths can be overridden by NF_FEED_URL, NF_CATALOG_FILE, NF_EXTRA_FILE (used by tests). | `sync/` |
| Weekly sync job | Mondays 11:00 UTC and on demand; runs `npm run sync`, commits catalog.json if it changed, then starts `pages.yml`. Runs from main only. | `.github/workflows/nora-catalog-sync.yml` |
| Publish settings | `pages.yml` "Build site" step passes repository variables NF_SUPABASE_URL and NF_SUPABASE_KEY to `sync/write-config.js`. | `.github/workflows/pages.yml` |
| Database | Tables, row level security, friend lookup function | `supabase/setup.sql` |
| Brad's retired pieces | 105 pieces from his "Nora Fleming Retired Pieces Master Tracker" sheet (83 minis, 9 bases and serveware, 13 paper goods and accessories), with variants, season, prices and notes. 50 have no item number; their id is `x:` plus the name. | `data/extra-items.csv`, and `public/data/catalog.json` (catalog holds only these 105 until the first store sync) |
| Suzy's Have list | 258 pieces from her "Suzy Nora - Inventory (Has)" sheet. 54 match the catalog (15 by item number, 39 by name, 8 of those set by hand). 204 have no match yet: 60 with an item number, 144 without. | `data/suzy-have.json` |
| Suzy import | `npm run have-list -- match` rematches unmatched rows against catalog.json (matched rows are kept). `npm run have-list -- sql` writes the import SQL. | `sync/have-list.js`, `sync/run-have-list.js`, `supabase/import-suzy-have.sql` (54 items now) |
| Guide and listing | Plain English use, Brad's setup steps, Suzy import steps | `README.md`, `project.json` |

## Tests and how they were run (2026-12-17)

| Check | Result | How |
|---|---|---|
| Unit tests (21) | All pass | `npm run test:unit` in the cloud session |
| Browser tests (18 tests, each on desktop and phone: 36 runs) | All pass on GitHub (run for commit c5b6246) | GitHub "Tests" workflow on each push (`python3 scripts/ci_status.py`). Not run in the cloud session: it had no Chrome, and installing Playwright needs Brad's OK. |
| Sync end to end | Pass | `tests/unit/run-sync.test.js` runs `sync/run-sync.js` against a local stand-in for the store feed. The real norafleming.com feed could not be reached from the cloud session (network blocked), so the first real sync has not run. |
| Database | Pass | `bash tests/db/check-db.sh`: local Postgres 16 with a stand-in for Supabase auth. Checks setup.sql runs twice, profiles are made, the Suzy import adds her marks and leaves existing marks alone, each person sees only their own marks, the friend lookup works, signed out callers are refused, and one person cannot write another's marks. |
| Site build | Pass | `python3 scripts/build_site.py` adds nora-collection to the hub; `write-config.js` writes config.js when both variables are set. |
| Workflow files | YAML parses | Not run: the sync job and the publish changes only run from main. |

## Not done yet

| Item | Why | Next step |
|---|---|---|
| Screenshots at desktop and phone width | No Chrome in the cloud session | `node ../../scripts/screenshot.mjs nora-collection` where Chrome exists, then look at Catalog (with a Details section open), My lists, Friends, Account |
| First real catalog sync | norafleming.com blocked from the cloud session | Runs on GitHub once merged (Actions, "Nora catalog sync", Run workflow) |
| Rematch Suzy's list against the full catalog | Needs the first sync | `npm run have-list -- match`, then `npm run have-list -- sql`, commit both files; send Brad the list of rows still unmatched (in `data/suzy-have.json`, match "none") |
| Merge to main | Brad's call; publishes the app | Merge `claude/nora-collection` into `main`, then `python3 scripts/ci_status.py` |

## Needs Brad

1. Create a free Supabase project and follow "One time setup" in `README.md` (database script, Site URL, two GitHub repository variables). Claude cannot sign up for accounts.
2. Say yes to merging the branch to `main`, which publishes the app at https://bjb81.github.io/claude-projects/nora-collection/.
3. After Suzy makes her account: run the import SQL with her email (README, "Loading Suzy's list").
4. Review the 39 name matches in `data/suzy-have.json` (match "name") and the unmatched rows after the rematch.

## Decisions and open questions

* Tracker columns Owned?, Condition and Price Paid were empty or FALSE for every row, so they were not copied. The tracker's image cells are only search placeholders, so retired pieces have no photos yet.
* Some pieces appear in both lists under different item numbers (tracker A03 Frosty Pal, Suzy's A172 frosty pal). Item numbers are kept as written; nothing was merged.
* Hand matches for Suzy (8): yellow Jumpin' Puddles, red and green Wrap It Up, green ornament, Castle in the Sand, Big Guy's Boot, Tip Toe Thru 'Em, Maple Lazy Susan.
* Not matched on purpose (unsure): "kickin' it - soccer ball" (A61?), "cracker tray" (R6?), "message board (pinstripes)" (W9?), "pink birdie - 2020" (Pink Birdie Dish?). Ask Brad or Suzy.
* Open question: should Brad's own Have marks come from the tracker? Its Owned? column is all FALSE today, so nothing was loaded for him.
