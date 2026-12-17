# Status: paused 2026-12-16

## Done
* Design: DESIGN.md (14 acceptance criteria)
* Web app: public/ (catalog, Have and Want, My lists, Friends by email, account, Home Screen icon)
* Catalog sync logic: sync/ (reads norafleming.com/products.json, keeps retired items, extra items from data/extra-items.csv)
* Database setup: supabase/setup.sql
* Tests: 12 unit and 32 browser tests, all passing

## Next steps
1. Add .github/workflows/nora-catalog-sync.yml: weekly plus on demand, runs `npm run sync`, commits catalog.json, then starts pages.yml with `gh workflow run`.
2. Edit pages.yml "Build site" step: env NF_SUPABASE_URL and NF_SUPABASE_KEY from repository variables.
3. Screenshots at desktop and phone width, review checklist.
4. README.md and project.json, merge to main, run scripts/ci_status.py.
5. Brad's setup steps: create free Supabase project, run setup.sql, set Auth Site URL to the app link, add the two GitHub repository variables, run the sync workflow once.
6. Load retired items Brad sends into data/extra-items.csv.
