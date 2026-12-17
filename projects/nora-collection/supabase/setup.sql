-- My Minis database setup. Paste this whole file into Supabase: SQL Editor, New query, Run.
-- Safe to run more than once.

-- One row per account, holding the email friends look up.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

-- Have and Want marks. One status per item per person.
create table if not exists public.collection (
  user_id uuid not null references auth.users on delete cascade,
  item_id text not null,
  status text not null check (status in ('have', 'want')),
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- Saved friends, by email.
create table if not exists public.friends (
  user_id uuid not null references auth.users on delete cascade,
  friend_email text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, friend_email)
);

alter table public.profiles enable row level security;
alter table public.collection enable row level security;
alter table public.friends enable row level security;

-- Each person sees and changes only their own rows. (select auth.uid()) runs once per query.
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "own collection" on public.collection;
create policy "own collection" on public.collection
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "own friends" on public.friends;
create policy "own friends" on public.friends
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Marks loaded for someone before they have an account, keyed by the email they will sign up with.
-- Row level security is on with no policies, so nobody can read or change this table through the API.
create table if not exists public.pending_marks (
  email text not null,
  item_id text not null,
  status text not null check (status in ('have', 'want')),
  created_at timestamptz not null default now(),
  primary key (email, item_id)
);
alter table public.pending_marks enable row level security;
revoke all on public.pending_marks from anon, authenticated;

-- Create the profile row when someone signs up, and move any marks waiting for their email into
-- their collection. Supabase changes auth.users.email only after the new address is confirmed.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, lower(new.email))
  on conflict (id) do update set email = excluded.email;
  insert into public.collection (user_id, item_id, status)
  select new.id, item_id, status from public.pending_marks where email = lower(new.email)
  on conflict (user_id, item_id) do nothing;
  delete from public.pending_marks where email = lower(new.email);
  return new;
end;
$$;

-- Only the trigger uses this function; nobody calls it through the API.
revoke all on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update of email on auth.users
  for each row execute function public.handle_new_user();

-- Profiles for accounts made before this script ran.
insert into public.profiles (id, email)
select id, lower(email) from auth.users where email is not null
on conflict (id) do nothing;

-- Read only friend lookup: item ids and statuses for one email. Signed in callers only.
create or replace function public.lists_for_email(p_email text)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then jsonb_build_object('found', false, 'items', '[]'::jsonb)
  else jsonb_build_object(
    'found', exists (select 1 from profiles where email = lower(trim(p_email))),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', c.item_id, 'status', c.status))
      from collection c join profiles p on p.id = c.user_id
      where p.email = lower(trim(p_email))
    ), '[]'::jsonb))
  end;
$$;

revoke all on function public.lists_for_email(text) from public, anon;
grant execute on function public.lists_for_email(text) to authenticated;
