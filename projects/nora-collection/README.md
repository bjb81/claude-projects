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

The app needs a free Supabase database for accounts and lists. Until it is connected, the app shows a "setup needed" screen.

| Step | Where | What to do |
|---|---|---|
| 1 | supabase.com | Create a free account and a new project. |
| 2 | Supabase: SQL Editor | Paste all of `supabase/setup.sql` and click Run. |
| 3 | Supabase: Authentication, URL Configuration | Set Site URL to the live link above, and add it to Redirect URLs. |
| 4 | Supabase: project API settings | Copy the Project URL and the publishable (anon) key. |
| 5 | GitHub: repo Settings, Secrets and variables, Actions, Variables tab | Add repository variables `NF_SUPABASE_URL` (the Project URL) and `NF_SUPABASE_KEY` (the publishable key). |
| 6 | GitHub | Merge the `claude/nora-collection` branch into `main`. The site publishes by itself after the tests pass. |
| 7 | GitHub: Actions, "Nora catalog sync", Run workflow | Loads the current catalog from norafleming.com. After that it runs every Monday. |

## Loading Suzy's list

Suzy's 258 pieces are in `data/suzy-have.json`. Each row shows which catalog piece it matches (by item number, or by name) or that it has no match yet.

| Step | What to do |
|---|---|
| 1 | After the first catalog sync, run `npm run have-list -- match` in this folder to match the rows that did not match before. Rows already matched stay as they are. |
| 2 | Run `npm run have-list -- sql`. It rewrites `supabase/import-suzy-have.sql`. |
| 3 | Suzy creates her account in the app. |
| 4 | In that file, replace PUT-HER-EMAIL-HERE with her sign in email (two places), paste it into the Supabase SQL Editor and click Run. The last line shows how many Have marks she has. |

## Data files

| File | What it holds |
|---|---|
| `public/data/catalog.json` | The catalog the app shows. Written by the sync. |
| `data/extra-items.csv` | Retired pieces that are not on norafleming.com (105 from Brad's tracker). Edit this file to add or fix retired pieces; the next sync picks up the changes. Pieces with no item number use an id that starts with `x:`. |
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
