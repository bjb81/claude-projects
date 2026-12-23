# Status: live and tested (2026-12-17)

Live at https://bjb81.github.io/claude-projects/nora-collection/ from `main`. The Supabase URL and publishable key are in `public/config.js` (public by design), so GitHub repository variables are optional. Supabase Auth URL configuration is set: Site URL and Redirect URL are the live link. Brad created his account (bjb81.bradbell@gmail.com) on 2026-12-17.

Live test in Brad's Chrome, signed in as Brad, 2026-12-17: catalog shows 491 of 491; search ("flower power") works; Details opens on a retired piece; Have and Want marks save to the database and survive a reload; My lists shows the counts; status filters and the empty message work; Friends lookup shows a "no account" message for an unknown email and shows the Wants and Has lists for a real one; Account shows the signed in email and catalog date; no console errors. Test marks were removed afterwards (0 marks left). Not tested live: Sign out, phone layout (phone layout is covered by the GitHub browser tests).

Live test 2026-12-17 afternoon, signed in as Brad: Friends tab shows Add friend; adding Suzy's email saves her at once (removed and added again to check), typing a friend already saved says so and opens their lists; search ("st. jude" gives 4 of 70 Wants) and the Minis, Bases and More filters work on her lists; the no match message shows. Account page shows the Password panel. After Gmail SMTP was set up, "Forgot password?" sent a reset email that reached Brad's inbox; Site URL and Redirect URL are both the app link, so reset links return to the app.

## New look and signed in header (2026-12-17)

| What | Detail |
|---|---|
| Header | Blush band under a thin magenta line, "my minis" in a light serif, and a pill showing "Signed in as" plus the email with its first letter in a circle. Tapping it opens Account. Hidden when signed out. On phones the pill sits on its own line so a long email fits. |
| Look | Warm white page, white cards with a soft pink shadow, pieces on a blush plate, pill shaped buttons, chips and inputs, deep magenta accent (#B3166C), green for Have. Source Serif 4 and Nunito Sans, kept in `public/fonts/`. In the spirit of norafleming.com, with no Nora Fleming logo, artwork or wordmark. Details in DESIGN.md, Visual direction. |
| Tests | New `tests/e2e/header.spec.js` (AC19). GitHub tests passed on desktop and phone (run 50077392663) and Pages published. |
| Live check in Brad's Chrome | Sign in screen loads the new files and fonts with no console errors; the header pill stays hidden when signed out. Catalog, My lists, Friends and Account were checked at desktop and 390 px phone width using the app's built in test data (a test account in the browser only, removed afterwards). Not checked live: the pill with Brad's real Supabase account, because that Chrome was signed out; it uses the same email the Account page already shows. |
| Cache | `index.html` loads `styles.css` and `app.js` with a `?v=` date so phones pick up changes at once. Bump it when those files change. |

## Done

| Area | What | Where |
|---|---|---|
| Design | 18 acceptance criteria | `DESIGN.md` |
| App | Catalog, Have and Want, My lists, Friends by email, account, Home Screen icon. Retired pieces have a closed Details section (theme, season, original price, resale value, variants, notes, source, and a link to a page for the piece). Pieces with no picture show a letter placeholder. | `public/` |
| Database | Supabase project `my-minis` (free plan, ref sjmzulwfgmwcioekhikq, us-east-2). Migrations `my_minis_setup` and `advisor_fixes` applied. Live test 13 of 13 passed; test accounts deleted afterwards. Only advisor note left: `lists_for_email` can be called by signed in users, which is on purpose (friend lookup). Database password is only in Supabase. | `supabase/setup.sql` |
| Catalog | 523 pieces (Dec 17: 6 from Shannon's want list: Hugs & Kisses (Red and White), Round Server (Pinstripes, picture from Juli's Wearable Art), Octagonal Platter (Pinstripes), Pedestal Server (Pearl), Soap and Lotion Set, Corner Flatware Holder, no item numbers yet; 5 from Kris's lists: Pinstripes Melamine Dainty Dishes MEL09, Walnut Tidbit Dish, Under The Sea (Fish), Sunning & Funning (Blue and White), Cheese/Charcuterie Insert; Bubble Bowl (Black) from Cindy's list; was 491; 20 more came from Suzy's want list). Original 491: 187 on norafleming.com (read 2026-12-17; gift cards and free store paperwork left out) and 304 retired. | `public/data/catalog.json` |
| Retired pieces and sources | Brad's tracker (93 rows), official Nora Fleming archive at archive.norafleming.com (76 pieces with item number, picture and page), Turnmeyer's complete retired mini checklist (123 pieces added that no other source had), pieces only on Suzy's list (41). 132 retired pieces have an item number, 142 have a description. Every row's `source` column says where its facts and picture came from. | `data/extra-items.csv` |
| Pictures | 504 of 520 have one (Dec 19: Lucky Star A55 and Pretty Pinecone White and Gold added from photos Brad sent; 10 pieces added since by other work have none yet. Dec 17: 11 more from Brad's second list, 2 flagged check it matches; before that 9 more from Brad's links and list; Cardinal towels and Parakeet napkins use Fairy Tales Inc. product photos, and Reindeer uses a Rudolph photo and may be the same piece as A285. Dec 17 picture search: 53 more from seller listing photos, hotlinked: 34 Mercari, 11 eBay, 3 Poshmark, 1 WorthPoint, plus 4 pattern swatches from Juli's Wearable Art for towels and napkins; each row's `source` names the listing). 31 pictures come from listings that do not name the piece exactly; their notes say "check it matches". Before that: all 187 store pieces, 76 official archive, 25 retailer listings, 47 Suzy's own photos in `public/img/pieces/`, 76 eBay listings. Search notes for the 16 still missing: project files `nora/picture-search/` (`round3-result*.tsv` has the reason for each). Ring In The Happiness was left blank: the only match was Wedding Bells A152, a guess. | `data/extra-items.csv` |
| Suzy's Have and Want lists | Have: 258 of 258 matched. Want: 70 of 70 matched (19 pieces added that were only on her want list). Both loaded into her account (suzy.brad.bell@gmail.com) on 2026-12-17. Her account now shows 257 Haves: A466 was unmarked from her account after the load, left as is. | `data/suzy-have.json`, `data/suzy-want.json`, `supabase/import-suzy-*.sql` |
| Cindy's Have and Want lists | Want: 21 of 21 matched (4 by hand: Harvest Happiness green is A124 and orange is A160; Pretty Pinecone White and Gold; Easter Fun A10, whose catalog notes say striped egg while her list says white polka dot). Loaded with the Haves the same way. Have: 83 of 83 matched (74 by name or by the same piece on Suzy's lists, 9 by hand; notes in the file). Bubble Bowl (Black) added to the catalog from her list, no picture or item number yet. She has no account yet: the 83 Have marks wait in `pending_marks` under her email and move into her collection when she signs up with it (trigger `handle_new_user`). Loaded 2026-12-17; her email is kept only in Supabase, not in this repository. | `data/cindy-have.json`, `data/cindy-want.json`, `supabase/import-cindy-*.sql` |
| Kris's Have and Want lists | Have: 89 of 89 matched (76 by name, 13 by hand) from her Google Sheet "Kiki's Inventory". Want: 72 of 72 matched (53 by name, 19 by hand) from Brad's message. 5 pieces added to the catalog from her lists (only MEL09 has a picture and item number). No account yet: 89 Have and 72 Want marks wait in `pending_marks` under her email and move into her collection when she signs up (trigger `handle_new_user`). Loaded 2026-12-17; her email is kept only in Supabase. | `data/kris-have.json`, `data/kris-want.json`, `supabase/import-kris-*.sql` |
| Shannon's Have and Want lists | Have: 84 of 84 matched (78 by name or by the same piece on earlier lists, 6 by hand). Want: 112 rows, 111 pieces (melamine chip & dip listed twice), all matched (83 by name, 29 by hand; 6 added to the catalog). No piece is on both lists. Same name variants kept apart: Harvest Happiness green A124 and orange A160; Deck the Halls red A171, blue A424, green x:green-ornament; Wrap It Up red x:wrap-it-up-red and green A418; Hugs & Kisses red and pink x:hugs-kisses (Have) and red and white x:hugs-kisses-red-and-white (Want). To check with her: party time is matched to Party Hat A01; Easter Fun A10 is described as striped, hers is white polka dot; Home of the Free A53 vs retired A53B. No account yet: 84 Have and 111 Want marks wait in `pending_marks` under her email. Loaded 2026-12-17; her email is kept only in Supabase. | `data/shannon-have.json`, `data/shannon-want.json`, `supabase/import-shannon-*.sql` |
| Friends | Add friend looks up the email and saves the friend in one step; a friend's Wants and Has lists have the catalog's search and Minis, Bases, More filters | `public/friends.js` |
| Password | Forgot password? on the sign in screen; Account page can change the password or email a reset link; a reset link opens Set a new password, then the app | `public/app.js` |
| Guide | README now has the Supabase details and Brad's remaining steps | `README.md` |

## Tests and how they were run (2026-12-18)

| Check | Result | How |
|---|---|---|
| Unit tests (28) | All pass | `node --test "tests/unit/*.test.js"`. New: gift cards are left out; extra items keep only https page links and their source. |
| Database (local) | 17 of 17 pass | `bash tests/db/check-db.sh` (local Postgres with a stand-in for Supabase auth) |
| Database (live Supabase) | 13 of 13 passed 2026-12-17 | Signed up two test accounts through Supabase auth, checked marks, row level security, friend lookup and the Suzy import, then deleted the test accounts. |
| Browser tests | Run on GitHub for each push | `python3 scripts/ci_status.py`. Not run in the cloud session: installing Playwright needs Brad's OK. |

## Needs Brad

1. Password reset emails: done 2026-12-17. Supabase now sends auth email through Brad's Gmail (Authentication, Emails, SMTP Settings: smtp.gmail.com, port 465, sender name My Minis, password is a Google app password kept only in Supabase). Up to 30 emails an hour. A test reset email reached Brad's inbox and its link returns to the app. Gmail is meant for personal mail, so a dedicated sender may deliver better later.
2. Look over the name matches in `data/suzy-have.json` (match "name") and the questions below.

## Not done yet

| Item | Why | Next step |
|---|---|---|
| Pictures for 16 pieces | No listing or page found that names them (mostly napkins and guest towels, signing event butterflies, and checklist names with no description); eBay sold search asks to verify you are human, so it was not used | Brad's or Suzy's own photos, or eBay sold search done by Brad |
| Item numbers for retired pieces with an `x:` id | No reliable source found | Same research; change the row's `sku` and the hand match in `data/suzy-have.json` together |
| Screenshots at desktop and phone width | No Chrome in the cloud session | `node ../../scripts/screenshot.mjs nora-collection` where Chrome exists |
| Real catalog sync from GitHub | Runs once merged | Actions, "Nora catalog sync", Run workflow |

## Decisions and open questions

* Item numbers are kept as each source wrote them. Brad's tracker A03, A09 and A60 use numbers the official archive gives to later pieces (A172, A173, A217); both are kept as separate pieces with a note.
* Suzy lists both "melamine guest towel holder" (MEL14) and "melamine guest towel - pinstripes"; the second is kept as its own piece with a note that it is probably the same as MEL14.
* Hand decisions for Suzy: "napkin & candy holder" is M9, "melamine chip & dip" is MEL15, "wrap it up! green bow" is A418, "melamine tray - pinstripes" is MEL12, "melamine square sectional - pinstripes" is MEL10, "jumpin' puddles yellow St. Jude #8" is A292, "flower power purple St. Jude #7" is the purple Flower Power from the checklist, and "flower power orange display mini" was added as its own piece (not confirmed).
* Cindy's hand matches: "happy birthday - birthday cake" is A20 Birthday Cake; "baseball mitt" with no description is the original A60 (her list also has "catch some fun!", A217); "round server" is plain B9 (not Swiss Dot); "updated garnish dish" is plain I5 (not pinstripes G9 or Swiss Dot); "bread tray - pinstripes" is Y9; "melamine divided dish" is MEL16B, the only divided dish in the catalog. All worth a check with her.
* Kris's hand matches worth a check with her: her two "o tannenbaum" rows are A173 (tree) and A09 (Christmas tree); "home of the free" is the current A53 (retired A53B also exists); "mel dainty dishes brights - pinstripes" is MEL09; "melamine square sectioned server" is MEL01; "keepsake box" is M4 (black, as for Suzy); "easter fun - easter egg (white polka dot)" is A10, described in the catalog as a striped egg; her want list has "under the sea" twice, so A244 is the octopus (as for Suzy) and the fish was added; she has A156 sunning & funning and wants a blue and white version, so that was added as its own piece (Cindy's blue and white row points at A156).
* Pending marks: `pending_marks` has row level security and no policies, so the app and friend lookup cannot read it; only the sign up trigger and the SQL Editor use it. The Supabase advisor lists this as information only.
* "keepsake box" on Suzy's list matched the 9 piece black keepsake box (M4) by name; worth a check.
* Tracker columns Owned?, Condition and Price Paid were empty or FALSE for every row, so Brad has no Have marks loaded.
