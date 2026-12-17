-- Load Suzy's Have list into her account: 54 catalog items.
-- Written by: npm run have-list -- sql (do not edit by hand; rerun after the catalog changes).
-- 1. She creates her account in the app first.
-- 2. Replace PUT-HER-EMAIL-HERE below with the email she signs in with.
-- 3. Paste the whole file into Supabase: SQL Editor, New query, Run.
-- Safe to run more than once. It adds Have marks and never changes a mark she already set.
with who as (select id from public.profiles where email = lower(trim('PUT-HER-EMAIL-HERE'))),
items (item_id) as (values
  ('A127'),
  ('A14'),
  ('A144'),
  ('A194'),
  ('A199'),
  ('A202'),
  ('A206'),
  ('A208'),
  ('A230'),
  ('A24'),
  ('A251'),
  ('A278'),
  ('A414'),
  ('A417'),
  ('A424'),
  ('A431'),
  ('A432'),
  ('A433'),
  ('A443'),
  ('A48'),
  ('A58'),
  ('A97'),
  ('MEL14'),
  ('x:all-dolled-up'),
  ('x:big-guy-s-boot'),
  ('x:color-me-happy-st-jude'),
  ('x:cup-of-ambition'),
  ('x:enchanted'),
  ('x:fa-la-la'),
  ('x:funky-fungi'),
  ('x:get-lit'),
  ('x:green-ornament'),
  ('x:happy-fry-day'),
  ('x:hay-there'),
  ('x:jumpin-puddles'),
  ('x:jumpin-puddles-yellow-st-jude'),
  ('x:loyalty-friendship-love'),
  ('x:maple-lazy-susan'),
  ('x:mummy-dearest'),
  ('x:nuts-about-fall'),
  ('x:ole'),
  ('x:party-animal'),
  ('x:peace-out'),
  ('x:pear-fection'),
  ('x:pretty-pinecone'),
  ('x:rudolph-the-red-nosed-reindeer'),
  ('x:smooches'),
  ('x:so-bootiful'),
  ('x:spooky-spaces'),
  ('x:tip-toe-thru-em'),
  ('x:winner-winner'),
  ('x:wrap-it-up-green'),
  ('x:wrap-it-up-red'),
  ('x:you-re-a-mason')
)
insert into public.collection (user_id, item_id, status)
select who.id, items.item_id, 'have' from who cross join items
on conflict (user_id, item_id) do nothing;

-- Check: this should show her count of Have marks. No row means the email did not match an account.
select p.email, count(c.item_id) as have_marks from public.profiles p
left join public.collection c on c.user_id = p.id and c.status = 'have'
where p.email = lower(trim('PUT-HER-EMAIL-HERE')) group by p.email;
