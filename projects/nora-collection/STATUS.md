# Status: paused 2026-12-17

## Done
* Design: DESIGN.md (14 acceptance criteria)
* Web app: public/ (catalog, Have and Want, My lists, Friends by email, account, Home Screen icon)
* Catalog sync logic: sync/ (reads norafleming.com/products.json, keeps retired items, extra items from data/extra-items.csv)
* Database setup: supabase/setup.sql
* Tests: 13 unit and 32 browser tests (unit tests rerun and passing 2026-12-17; browser tests not rerun, they use the fixture catalog)
* Brad's data loaded 2026-12-17 (see "Brad's data" below)

## Brad's data

| File | What it holds | Source |
|---|---|---|
| `data/extra-items.csv` | 105 retired items: 83 minis, 9 bases and serveware, 13 paper goods and accessories. Columns sku, id, name, category, image, description, season, variants, retail, resale, notes. 50 items have no item number, so their id is `x:` plus the name (for example `x:ole`). | Google Sheet "Nora Fleming Retired Pieces Master Tracker", tabs Retired Minis, Bases & Serveware, Paper Goods & Accessories |
| `public/data/catalog.json` | The same 105 items, written with `parseExtraCsv` (onSite false, firstSeen null). The store items are not in it yet, because the store sync has not run. | Built from `data/extra-items.csv` |
| `data/suzy-have.json` | Suzy's 258 Have pieces: code, name, type, notes, itemId, match. 54 map to a catalog item (15 by item number, 39 by name, worth a check). 204 are not in the catalog yet: 60 with an item number, 144 with none. | Google Sheet "Suzy Nora - Inventory (Has)" |

Notes on the data:
* `parseExtraCsv` now reads the optional id and detail columns, and turns season and description into search tags. The detail fields (variants, retail, resale, notes) are on each catalog item but no screen shows them yet.
* The tracker's Owned?, Condition and Price Paid columns were empty or FALSE for every row, so they were not copied. Its image cells are only "Search Image" placeholders, so image is empty.
* Some pieces appear in both lists under different item numbers (for example tracker A03 Frosty Pal and Suzy's A172 frosty pal). Item numbers are kept as written; nothing was merged.

## Next steps
1. Add .github/workflows/nora-catalog-sync.yml: weekly plus on demand, runs `npm run sync`, commits catalog.json, then starts pages.yml with `gh workflow run`.
2. Edit pages.yml "Build site" step: env NF_SUPABASE_URL and NF_SUPABASE_KEY from repository variables.
3. Screenshots at desktop and phone width, review checklist.
4. README.md and project.json, merge to main, run scripts/ci_status.py.
5. Brad's setup steps: create free Supabase project, run setup.sql, set Auth Site URL to the app link, add the two GitHub repository variables, run the sync workflow once.
6. Done 2026-12-17: retired items loaded into data/extra-items.csv and catalog.json.
7. After the first store sync: rerun matching for `data/suzy-have.json` against the full catalog (by item number first, then name), and list what still has no match for Brad to review.
8. Load Suzy's Have list into her account: once she has an account, add a one time import (for example a SQL insert into `collection` for her user id with status have, or an Import button on the Account screen). Only rows with an itemId can be loaded.
9. Optional: show variants, season and retail on the item card or a detail view.
