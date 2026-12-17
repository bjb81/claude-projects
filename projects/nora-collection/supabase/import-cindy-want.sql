-- Load Cindy's Want list before she has an account: 21 catalog items.
-- Written by: npm run have-list -- pending (do not edit by hand; rerun after the catalog changes).
-- 1. Replace PUT-HER-EMAIL-HERE below everywhere it appears with the email she will sign up with.
-- 2. Paste the whole file into Supabase: SQL Editor, New query, Run.
-- The marks wait until she signs up with that email, then show as her own.
-- If she already has an account, they are added now. Safe to run more than once; never changes a mark she set.
with who as (select lower(trim('PUT-HER-EMAIL-HERE')) as email),
items (item_id) as (values
  ('A082'),
  ('A090'),
  ('A10'),
  ('A124'),
  ('A160'),
  ('A200'),
  ('A216'),
  ('A218'),
  ('A220'),
  ('A224'),
  ('A255'),
  ('MEL04'),
  ('MEL20'),
  ('x:chillin-chair-green'),
  ('x:flora'),
  ('x:gourd'),
  ('x:guiding-light'),
  ('x:orange-you-happy'),
  ('x:pretty-pinecone-white-and-gold'),
  ('x:sunny-daze'),
  ('x:tini')
),
waiting as (
  insert into public.pending_marks (email, item_id, status)
  select who.email, items.item_id, 'want' from who cross join items
  where not exists (select 1 from public.profiles p where p.email = who.email)
  on conflict (email, item_id) do nothing returning 1
)
insert into public.collection (user_id, item_id, status)
select p.id, items.item_id, 'want' from who join public.profiles p on p.email = who.email cross join items
on conflict (user_id, item_id) do nothing;

-- Check: marks waiting for the email, and marks already in an account with that email.
select (select count(*) from public.pending_marks where email = lower(trim('PUT-HER-EMAIL-HERE'))) as waiting,
  (select count(*) from public.collection c join public.profiles p on p.id = c.user_id where p.email = lower(trim('PUT-HER-EMAIL-HERE')) and c.status = 'want') as in_account;
