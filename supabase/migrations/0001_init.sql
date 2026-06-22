-- My Bookshelf — initial schema
-- Run in the Supabase SQL editor (or `supabase db push`). Idempotent.

-- ── Extensions ─────────────────────────────────────────────
create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ── Enum: shelf status ─────────────────────────────────────
do $$
begin
  if not exists (select 1 from pg_type where typname = 'shelf_status') then
    create type public.shelf_status as enum ('want', 'reading', 'read');
  end if;
end $$;

-- ── profiles (one row per auth user) ───────────────────────
create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  username    text unique,
  display_name text,
  avatar_url  text,
  level       int not null default 0,
  created_at  timestamptz not null default now()
);

-- ── books (shared metadata cache) ──────────────────────────
create table if not exists public.books (
  id            uuid primary key default gen_random_uuid(),
  source        text not null default 'google',  -- google | openlibrary | manual
  source_id     text,                              -- volumeId / OLID
  isbn13        text,
  title         text not null,
  subtitle      text,
  authors       text[] not null default '{}',
  cover_url     text,
  thumbnail_url text,
  page_count    int,
  published_date text,
  categories    text[] not null default '{}',
  description   text,
  created_at    timestamptz not null default now(),
  unique (source, source_id)
);

-- ── shelf_items (user <-> book) ────────────────────────────
create table if not exists public.shelf_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  book_id     uuid not null references public.books(id) on delete cascade,
  status      public.shelf_status not null default 'want',
  rating      int check (rating between 1 and 5),
  review      text,
  shelf_genre text,
  position    int,
  started_at  date,
  finished_at date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, book_id)
);

create index if not exists shelf_items_user_idx   on public.shelf_items(user_id);
create index if not exists shelf_items_status_idx on public.shelf_items(user_id, status);

-- ── reading_stats view (respects RLS of caller) ────────────
create or replace view public.reading_stats
with (security_invoker = on) as
select
  s.user_id,
  count(*) filter (where s.status = 'read')    as books_read,
  count(*) filter (where s.status = 'reading') as books_reading,
  count(*) filter (where s.status = 'want')    as books_want,
  coalesce(sum(b.page_count) filter (where s.status = 'read'), 0) as pages_read,
  coalesce(round(avg(s.rating) filter (where s.rating is not null), 2), 0) as avg_rating
from public.shelf_items s
join public.books b on b.id = s.book_id
group by s.user_id;

-- ── updated_at trigger for shelf_items ─────────────────────
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists shelf_items_touch on public.shelf_items;
create trigger shelf_items_touch
  before update on public.shelf_items
  for each row execute function public.touch_updated_at();

-- ── auto-create a profile when a user signs up ─────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── Row Level Security ─────────────────────────────────────
alter table public.profiles    enable row level security;
alter table public.books       enable row level security;
alter table public.shelf_items enable row level security;

-- profiles: public read, self write
drop policy if exists profiles_read_all   on public.profiles;
drop policy if exists profiles_write_self on public.profiles;
create policy profiles_read_all   on public.profiles for select using (true);
create policy profiles_write_self on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);

-- books: public read; authenticated users may cache (insert/update)
drop policy if exists books_read_all  on public.books;
drop policy if exists books_write_auth on public.books;
create policy books_read_all  on public.books for select using (true);
create policy books_write_auth on public.books for all to authenticated
  using (true) with check (true);

-- shelf_items: public read (anyone can view a shelf), owner-only writes
drop policy if exists shelf_read_all   on public.shelf_items;
drop policy if exists shelf_write_self on public.shelf_items;
create policy shelf_read_all   on public.shelf_items for select using (true);
create policy shelf_write_self on public.shelf_items for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
