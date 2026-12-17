-- Load Kris's Want list before she has an account: 72 catalog items.
-- Written by: npm run have-list -- pending (do not edit by hand; rerun after the catalog changes).
-- 1. Replace PUT-HER-EMAIL-HERE below everywhere it appears with the email she will sign up with.
-- 2. Paste the whole file into Supabase: SQL Editor, New query, Run.
-- The marks wait until she signs up with that email, then show as her own.
-- If she already has an account, they are added now. Safe to run more than once; never changes a mark she set.
with who as (select lower(trim('PUT-HER-EMAIL-HERE')) as email),
items (item_id) as (values
  ('A051'),
  ('A079'),
  ('A10'),
  ('A105'),
  ('A11'),
  ('A114'),
  ('A141'),
  ('A148'),
  ('A161'),
  ('A181'),
  ('A192'),
  ('A197'),
  ('A200'),
  ('A202'),
  ('A206'),
  ('A211'),
  ('A219'),
  ('A244'),
  ('A247'),
  ('A251'),
  ('A278'),
  ('A283'),
  ('A40'),
  ('A42'),
  ('A421'),
  ('A423'),
  ('A435'),
  ('A447'),
  ('A55'),
  ('A70'),
  ('J6'),
  ('L3'),
  ('M4'),
  ('MEL04'),
  ('x:anchor'),
  ('x:butterfly-flutter-by-2019'),
  ('x:cheese-charcuterie-insert'),
  ('x:chillin-chair-green'),
  ('x:chillin-chair-red'),
  ('x:chip-and-dip'),
  ('x:christmas-bloom'),
  ('x:don-t-be-a-crab'),
  ('x:eggstra-special'),
  ('x:everything-egg-cellent'),
  ('x:fleur-de-lis'),
  ('x:funky-flower'),
  ('x:garden-of-joy-blue'),
  ('x:guiding-light'),
  ('x:horsin-around'),
  ('x:i-ll-drink-to-that'),
  ('x:jump-in'),
  ('x:magical-castle-st-jude'),
  ('x:no-bones-about-it'),
  ('x:okey-dokey-artichokey'),
  ('x:pasta-bowl'),
  ('x:peeps-bunny-purple'),
  ('x:peeps-chick'),
  ('x:pretty-pinecone-white-and-gold'),
  ('x:scarecrow'),
  ('x:she-sells-seashells'),
  ('x:skull'),
  ('x:sprinkle-me-with-love'),
  ('x:sprinkle-me-with-love-green'),
  ('x:start-your-engines'),
  ('x:sunning-funning-blue-white'),
  ('x:tini'),
  ('x:under-the-sea-fish'),
  ('x:vase'),
  ('x:vertical-napkin-holder'),
  ('x:wavy-egg'),
  ('x:whale-hello-there-st-jude'),
  ('x:you-re-the-one')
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
