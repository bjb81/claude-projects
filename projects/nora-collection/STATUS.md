# Status: live and tested (2026-12-17)

Live at https://bjb81.github.io/claude-projects/nora-collection/ from `main`. The Supabase URL and publishable key are in `public/config.js` (public by design), so GitHub repository variables are optional. Supabase Auth URL configuration is set: Site URL and Redirect URL are the live link. Brad created his account (bjb81.bradbell@gmail.com) on 2026-12-17.

Live test in Brad's Chrome, signed in as Brad, 2026-12-17: catalog shows 491 of 491; search ("flower power") works; Details opens on a retired piece; Have and Want marks save to the database and survive a reload; My lists shows the counts; status filters and the empty message work; Friends lookup shows a "no account" message for an unknown email and shows the Wants and Has lists for a real one; Account shows the signed in email and catalog date; no console errors. Test marks were removed afterwards (0 marks left). Not tested live: Sign out, Forgot password email, Save friend, phone layout (phone layout is covered by the GitHub browser tests).

## Done

| Area | What | Where |
|---|---|---|
| Design | 16 acceptance criteria | `DESIGN.md` |
| App | Catalog, Have and Want, My lists, Friends by email, account, Home Screen icon. Retired pieces have a closed Details section (theme, season, original price, resale value, variants, notes, source, and a link to a page for the piece). Pieces with no picture show a letter placeholder. | `public/` |
| Database | Supabase project `my-minis` (free plan, ref sjmzulwfgmwcioekhikq, us-east-2). Migrations `my_minis_setup` and `advisor_fixes` applied. Live test 13 of 13 passed; test accounts deleted afterwards. Only advisor note left: `lists_for_email` can be called by signed in users, which is on purpose (friend lookup). Database password is only in Supabase. | `supabase/setup.sql` |
| Catalog | 491 pieces: 187 on norafleming.com (read 2026-12-17; gift cards and free store paperwork left out) and 304 retired. | `public/data/catalog.json` |
| Retired pieces and sources | Brad's tracker (93 rows), official Nora Fleming archive at archive.norafleming.com (76 pieces with item number, picture and page), Turnmeyer's complete retired mini checklist (123 pieces added that no other source had), pieces only on Suzy's list (41). 132 retired pieces have an item number, 142 have a description. Every row's `source` column says where its facts and picture came from. | `data/extra-items.csv` |
| Pictures | 288 of 491 pieces have one: all 187 store pieces, plus 101 retired (76 official archive, 25 retailer listings: Findlay Rowe Designs, Juli's Wearable Art, Coast 2 Coast Collection, Kitchen Kapers, My Secret Garden, Post86 Fiesta reference guide). 203 retired pieces still have none; their notes say "Picture not found yet" (or "Item number and picture not found yet"). eBay and Poshmark seller photos were not used. | `data/extra-items.csv` |
| Suzy's Have list | 258 of 258 rows point to a catalog piece: 75 by item number, 122 by name, 61 checked by hand. Import SQL regenerated with all 258. Not run: Suzy needs an account first. | `data/suzy-have.json`, `supabase/import-suzy-have.sql` |
| Guide | README now has the Supabase details and Brad's remaining steps | `README.md` |

## Tests and how they were run (2026-12-18)

| Check | Result | How |
|---|---|---|
| Unit tests (23) | All pass | `node --test "tests/unit/*.test.js"`. New: gift cards are left out; extra items keep only https page links and their source. |
| Database (local) | 8 of 8 pass | `bash tests/db/check-db.sh` (local Postgres with a stand-in for Supabase auth) |
| Database (live Supabase) | 13 of 13 passed 2026-12-17 | Signed up two test accounts through Supabase auth, checked marks, row level security, friend lookup and the Suzy import, then deleted the test accounts. |
| Browser tests | Run on GitHub for each push | `python3 scripts/ci_status.py`. Not run in the cloud session: installing Playwright needs Brad's OK. |

## Needs Brad

1. Nothing blocks the app.
2. After Suzy makes her account: run `supabase/import-suzy-have.sql` with her email (Claude can run it through Supabase).
3. Look over the name matches in `data/suzy-have.json` (match "name") and the questions below.

## Not done yet

| Item | Why | Next step |
|---|---|---|
| Pictures for 203 retired pieces | Mostly early minis (A01 to A61 era) and checklist pieces with no retailer page left; only seller photos exist | Search more retailer sites, or ask Brad whether eBay or his own photos are fine |
| Item numbers for retired pieces with an `x:` id | No reliable source found | Same research; change the row's `sku` and the hand match in `data/suzy-have.json` together |
| Screenshots at desktop and phone width | No Chrome in the cloud session | `node ../../scripts/screenshot.mjs nora-collection` where Chrome exists |
| Real catalog sync from GitHub | Runs once merged | Actions, "Nora catalog sync", Run workflow |

## Decisions and open questions

* Item numbers are kept as each source wrote them. Brad's tracker A03, A09 and A60 use numbers the official archive gives to later pieces (A172, A173, A217); both are kept as separate pieces with a note.
* Suzy lists both "melamine guest towel holder" (MEL14) and "melamine guest towel - pinstripes"; the second is kept as its own piece with a note that it is probably the same as MEL14.
* Hand decisions for Suzy: "napkin & candy holder" is M9, "melamine chip & dip" is MEL15, "wrap it up! green bow" is A418, "melamine tray - pinstripes" is MEL12, "melamine square sectional - pinstripes" is MEL10, "jumpin' puddles yellow St. Jude #8" is A292, "flower power purple St. Jude #7" is the purple Flower Power from the checklist, and "flower power orange display mini" was added as its own piece (not confirmed).
* "keepsake box" on Suzy's list matched the 9 piece black keepsake box (M4) by name; worth a check.
* Tracker columns Owned?, Condition and Price Paid were empty or FALSE for every row, so Brad has no Have marks loaded.
