-- Load Suzy's Want list into her account: 70 catalog items.
-- Written by: npm run have-list -- sql (do not edit by hand; rerun after the catalog changes).
-- 1. She creates her account in the app first.
-- 2. Replace PUT-HER-EMAIL-HERE below with the email she signs in with.
-- 3. Paste the whole file into Supabase: SQL Editor, New query, Run.
-- Safe to run more than once. It adds Want marks and never changes a mark she already set.
with who as (select id from public.profiles where email = lower(trim('PUT-HER-EMAIL-HERE'))),
items (item_id) as (values
  ('A016'),
  ('A051'),
  ('A052'),
  ('A065'),
  ('A079'),
  ('A082'),
  ('A085'),
  ('A09'),
  ('A090'),
  ('A103'),
  ('A107'),
  ('A109'),
  ('A11'),
  ('A111'),
  ('A113'),
  ('A114'),
  ('A116'),
  ('A118'),
  ('A119'),
  ('A124'),
  ('A125'),
  ('A132'),
  ('A135'),
  ('A141'),
  ('A148'),
  ('A151'),
  ('A153'),
  ('A154'),
  ('A158'),
  ('A160'),
  ('A161'),
  ('A164'),
  ('A175'),
  ('A181'),
  ('A190'),
  ('A192'),
  ('A193'),
  ('A197'),
  ('A211'),
  ('A219'),
  ('A220'),
  ('A229'),
  ('A245'),
  ('A247'),
  ('A255'),
  ('A291'),
  ('A33'),
  ('C3'),
  ('C9D'),
  ('C9E'),
  ('D3'),
  ('D5'),
  ('F6'),
  ('HOL01'),
  ('I3B'),
  ('I5'),
  ('J3'),
  ('J6'),
  ('L3'),
  ('L4'),
  ('MEL01'),
  ('PHR02'),
  ('PP'),
  ('T3'),
  ('T5'),
  ('W6'),
  ('X6'),
  ('Y3'),
  ('Z4'),
  ('Z9A')
)
insert into public.collection (user_id, item_id, status)
select who.id, items.item_id, 'want' from who cross join items
on conflict (user_id, item_id) do nothing;

-- Check: this should show her count of Want marks. No row means the email did not match an account.
select p.email, count(c.item_id) as want_marks from public.profiles p
left join public.collection c on c.user_id = p.id and c.status = 'want'
where p.email = lower(trim('PUT-HER-EMAIL-HERE')) group by p.email;
