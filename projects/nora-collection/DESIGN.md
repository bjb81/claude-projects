# My Minis: Nora Fleming collection tracker

## Request and assumptions

* Brad wants a phone app for his Nora Fleming collection, to replace the current app.
* The full Nora Fleming catalog is in the app. He marks each item Have or Want.
* Friends type his email to see his Have and Want lists, read only.
* The catalog updates itself from norafleming.com on a schedule.
* Users: Brad and a few friends, on iPhone. Web app added to the Home Screen, not an App Store app.

Assumptions:

| Assumption | Why |
|---|---|
| Statuses are Have, Want, or nothing. One status per item. | Brad said "have and want only" |
| Friends need their own account to look up someone's lists | Brad said "me and a few friends" use the app; this keeps lists away from strangers who only have the link |
| Retired items stay in the catalog, marked retired, after they leave the site | A collection holds many retired minis |
| Retired minis that were never on the current site come from `data/extra-items.csv` | Brad offered to load a lot of data |
| The app name is "My Minis" and it uses no Nora Fleming logo | Avoids looking like an official Nora Fleming app |

## Goal

Track which Nora Fleming items you have and want, and see a friend's lists by their email.

## Features

1. Catalog of every item on norafleming.com plus retired items, with photo, name, and item number.
2. Search by name, item number, or theme (for example "christmas" or "helmet").
3. Filter by type (Minis, Bases, More) and by status (Have, Want, Not marked).
4. Mark any item Have or Want with one tap; tap again to clear.
5. My lists: counts and grids of Have and Want.
6. Friends: enter a friend's email and tap Add friend, which saves them at once and shows their Have and Want lists read only, with the same search and type filters as the catalog. Saved friends open with one tap.
7. Accounts: create account, sign in, sign out, reset password.
8. Daily catalog sync from norafleming.com. New items are added, items no longer on the site are marked retired, and nothing is deleted.
9. Installable to the iPhone Home Screen.

## Screens

| Screen | Contents | Main action |
|---|---|---|
| Sign in | Email, password, Sign in, Create account, Forgot password | Sign in |
| Catalog | Search box, type and status filters, grid of item cards with Have and Want buttons | Mark Have or Want |
| My lists | Have and Want toggle with counts, grid of items | Review lists |
| Friends | Email box, Add friend, your friends, friend's Have and Want lists with search and type filters | Add and view a friend |
| Account | Signed in email, how to share, catalog update date, Sign out | Sign out |
| Setup needed | Shown only when the database is not connected yet | None |

## Data

| Data | Fields | Stored in |
|---|---|---|
| Catalog | id (item number, or `h:` plus web handle when no item number), sku, name, category (mini, base, other), image, url, price, tags, firstSeen, onSite | `public/data/catalog.json`, written by the sync |
| Extra items | sku, id (when there is no sku), name, category, image, and optional description, season, variants, retail, resale, notes | `data/extra-items.csv`, edited by hand |
| Suzy's Have list (to import) | code, name, type, notes, itemId, match | `data/suzy-have.json` |
| Profiles | user id, email | Supabase `profiles` |
| Collection | user id, item id, status (have or want), updated time | Supabase `collection` |
| Saved friends | user id, friend email | Supabase `friends` |

Row level security: each user reads and writes only their own rows. A friend lookup goes through the `lists_for_email` database function, which returns only item ids and statuses and requires a signed in caller.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC1 | A new user can create an account and sign in; a signed out user sees the sign in screen |
| AC2 | The catalog shows every item with photo, name, and item number |
| AC3 | Search matches name, item number, and theme tags |
| AC4 | Type and status filters narrow the catalog |
| AC5 | Tapping Have or Want marks the item; tapping the same button again clears it; one status per item |
| AC6 | Marks survive a page reload |
| AC7 | My lists shows Have and Want counts and the matching items |
| AC8 | Entering a friend's email shows their Have and Want lists with no Have or Want buttons |
| AC9 | An unknown email shows a clear "no account" message; a badly formed email shows a format message |
| AC10 | Add friend saves the friend at once (no separate Save step); a saved friend opens again with one tap and can be removed |
| AC11 | Retired items show a Retired label |
| AC12 | The sync adds new items, keeps firstSeen, marks missing items retired, merges extra items, and refuses to write when the site returns nothing |
| AC13 | When the database is not configured, the app shows a setup message instead of breaking |
| AC14 | Layout fits a 390 px phone with tap targets of at least 44 px |
| AC15 | Retired items show a closed Details section (theme, season, original price, resale value, variants, notes) when the extra items CSV has them; items with no item number work like any other |
| AC16 | A Have or Want list kept as a file (Suzy's) matches to catalog items by item number, then by unique name, and turns into SQL that loads it into one account without changing marks already set |
| AC17 | A friend's list has a search box and Minis, Bases and More filters like the catalog, with a count and a clear message when nothing matches |
| AC18 | Forgot password? on the sign in screen emails a reset link; the link opens Set a new password and then the app; the Account page can change the password or email a reset link |
| AC20 | A piece first seen by the catalog update after the starting load (catalog.json `baseline`) shows a New badge for 30 days, and the New status filter shows only those pieces; pieces from the starting load never show New |
| AC21 | The catalog update runs daily; a failed run opens a GitHub issue that mentions Brad (or comments on the open one); after 45 days with no commits it makes a small keep alive commit so GitHub does not switch the schedule off |
| AC19 | When signed in, the header shows the account email with its first letter in a circle and opens Account when tapped; it is hidden when signed out and fits a 390 px phone with a long email |

## Test plan

| AC | Test |
|---|---|
| AC1 | e2e `auth.spec.js` |
| AC2, AC3, AC4, AC11 | e2e `catalog.spec.js`, unit `logic.test.js` |
| AC5, AC6 | e2e `marks.spec.js` |
| AC7 | e2e `marks.spec.js` |
| AC8, AC9, AC10, AC17 | e2e `friends.spec.js`, unit `logic.test.js` |
| AC12 | unit `sync.test.js`, `run-sync.test.js` |
| AC13, AC18 | e2e `auth.spec.js` |
| AC14 | e2e `layout.spec.js` |
| AC19 | e2e `header.spec.js` |
| AC15 | e2e `catalog.spec.js` |
| AC20 | e2e `new.spec.js`, unit `logic.test.js`, `run-sync.test.js` |
| AC21 | Workflow `nora-catalog-sync.yml`, checked with a manual run after merge |
| AC16 | unit `have-list.test.js`, `want-list.test.js`; database check `tests/db/check-db.sh` (local Postgres) |

Browser tests run against an in memory backend (`backend-memory.js`) with the same interface as the Supabase backend, and a fixture catalog served through Playwright routing.

## Tech choices

| Choice | Why |
|---|---|
| Static site on GitHub Pages plus Supabase (free tier) for accounts and the shared database | Needs logins and shared data. Supabase gives tested email and password sign in, password reset, and row level security with no server code to maintain. Keeps the free, auto published Pages setup. This differs from the repo's default `vercel` type for shared data; recorded here on purpose. |
| Supabase URL and publishable key injected at publish time from GitHub repository variables `NF_SUPABASE_URL` and `NF_SUPABASE_KEY` | Nothing key shaped is committed. The publishable key is meant for browsers; row level security protects the data. |
| supabase-js 2.120.1 vendored in `public/vendor/` | No CDN dependency |
| Catalog sync as a GitHub Action (`nora-catalog-sync.yml`), daily plus on demand, with a failure issue and a keep alive commit | GitHub's servers can reach norafleming.com; commits `catalog.json` and then starts the publish workflow |
| Catalog source: the store's public `products.json` feed | Structured data with item numbers and photo links; no page scraping |
| Photos load from the store's image CDN, not copied | Keeps the repo small and credits the source |

## Visual direction

Updated 2026-12-17 at Brad's request: he found the cobalt pinstripe look too plain and asked for something in the spirit of norafleming.com. The new look takes its general feel (white and blush, a bright pink accent, a light serif, lots of air) and is drawn fresh: no Nora Fleming logo, artwork, wordmark or photos, so the app still reads as Brad's own.

| Token | Value |
|---|---|
| Page | #FFFAF8 (warm white) |
| Cards | #FFFFFF with a soft pink tinted shadow |
| Blush (header band, plates) | #FBE4E1 |
| Ink (text) | #2B2326, soft text #6B5A60 |
| Accent (buttons, selected chips, Want) | #B3166C deep magenta, 6.5 to 1 contrast with white |
| Leaf (Have) | #2F7A57 |
| Type | Source Serif 4 for headings and names, Nunito Sans for text; both kept in `public/fonts/` (Open Font License) so nothing loads from another site |
| Shapes | Pill buttons, chips and inputs; 18 to 20 px card corners |

The one memorable element: every piece sits on a soft blush plate (a white circle on a blush square), and the header is a blush band under a thin magenta line, with the app name in lowercase serif and a pill on the right showing who is signed in.
