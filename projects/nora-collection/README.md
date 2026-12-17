# My Minis

A phone app for a Nora Fleming collection. It holds the full catalog (current pieces from norafleming.com plus retired pieces), lets each person mark pieces Have or Want, and lets friends see each other's lists by email, read only.

Live link (after the setup below and a merge to main): https://bjb81.github.io/claude-projects/nora-collection/

## How to use it

| Step | What to do |
|---|---|
| 1 | Open the live link on your iPhone. Tap Share, then Add to Home Screen, so it opens like an app. |
| 2 | Create an account with your email and a password, then sign in. |
| 3 | On Catalog, search by name, item number or theme (for example "christmas"), or filter by Minis, Bases or More. |
| 4 | Tap Have or Want on a piece. Tap the same button again to clear it. Retired pieces show a Retired label, and many have a Details section with season, original price and variants. |
| 5 | My lists shows your Have and Want pieces with counts. |
| 6 | On Friends, type a friend's email to see their lists. Save a friend to open their lists with one tap. |

## One time setup (Brad)

The app needs a Supabase database for accounts and lists. Until it is connected, the app shows a "setup needed" screen.

The database is already made: Supabase project `my-minis` on the free plan, with `supabase/setup.sql` applied and checked. The database password lives only in Supabase (Project Settings, Database); it is not in this repo.

| Step | Where | What to do |
|---|---|---|
| 1 | Done | Supabase Authentication, URL Configuration: Site URL and Redirect URL are the live link (set 2026-12-17). |
| 2 | Done | The database address and publishable key are in `public/config.js` (both safe to be public). GitHub repository variables `NF_SUPABASE_URL` and `NF_SUPABASE_KEY` are optional and replace them at publish time. Never put the secret or service role key anywhere in this repo. |
| 3 | Done | Merged into `main` on 2026-12-17. The site publishes by itself after the tests pass. |
| 4 | GitHub: Actions, "Nora catalog sync", Run workflow | Refreshes the catalog from norafleming.com. After that it runs every day. |

Free plan note: Supabase limits how many sign up emails it sends per hour, so if a confirmation email is slow, wait and try again.

## Loading Suzy's list

Suzy's 258 pieces are in `data/suzy-have.json`, and every row now points to a catalog piece: 75 by item number, 122 by name, and 61 checked by hand. Pieces that were only on her list were added to the catalog (source "Suzy's inventory list"). `supabase/import-suzy-have.sql` is ready with all 258.

| Step | What to do |
|---|---|
| 1 | Suzy creates her account in the app. |
| 2 | In `supabase/import-suzy-have.sql`, replace PUT-HER-EMAIL-HERE with her sign in email, paste it into the Supabase SQL Editor and click Run. The last line shows how many Have marks she has. |
| 3 | If the catalog changes later, run `npm run have-list -- match` and `npm run have-list -- sql` in this folder first. Rows already matched stay as they are. |

## Data files

| File | What it holds |
|---|---|
| `public/data/catalog.json` | The catalog the app shows. Written by the sync. |
| `data/extra-items.csv` | Retired pieces that are not on norafleming.com: Brad's tracker, the official Nora Fleming archive, a full retired mini checklist (Turnmeyer's) and pieces only on Suzy's list. Columns include `url` (a page for the piece) and `source` (where each fact and picture came from). Edit this file to add or fix retired pieces; the next sync picks up the changes. Pieces with no item number use an id that starts with `x:`. Notes that say "Picture not found yet" or "not confirmed yet" mark what still needs checking. |
| `data/suzy-have.json` | Suzy's Have list, waiting to be loaded into her account. |

## For developers

| Task | Command |
|---|---|
| All tests (unit and browser) | `bash scripts/test.sh nora-collection` from the repo root |
| Unit tests only | `npm run test:unit` |
| Database check (needs Postgres installed locally) | `bash tests/db/check-db.sh` |
| Update the catalog by hand | `npm run sync` |
| Preview locally | `node ../../scripts/serve.mjs public 4202`, then open http://localhost:4202 |

See `DESIGN.md` for the acceptance criteria and the test for each, and `STATUS.md` for where the work stands.

## Keeping up with new releases

| What happens | Detail |
|---|---|
| Daily update | Every day at about 5 AM Chicago time, GitHub reads norafleming.com and adds new pieces. Pieces that leave the site stay in the catalog, marked Retired. |
| New badge | Pieces added by the update show New for 30 days. On Catalog, the New filter lists only those pieces. |
| Failure alert | If an update fails, GitHub opens an issue titled "Nora catalog sync failed" and mentions @bjb81, so GitHub sends an email. Close the issue once it is fixed. |
| Schedule kept on | GitHub turns off schedules in public repositories after 60 days with no activity. After 45 quiet days the update makes a small commit to `data/last-check.txt` to prevent that. |
| Pieces the store never lists | Add them to `data/extra-items.csv`, or send them to Claude. |
