create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create table if not exists public.lessons (
  id text primary key,
  title text not null default '',
  key text not null default 'A',
  bpm integer not null default 90 check (bpm between 40 and 240),
  style text not null default 'Blues',
  trade integer not null default 4,
  seed integer not null default 1,
  turns jsonb not null default '[]'::jsonb,
  backing jsonb not null default '{"kind":"gen"}'::jsonb,
  teacher jsonb not null default '{"kind":"gen"}'::jsonb,
  published boolean not null default true,
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id text not null references public.lessons (id) on delete cascade,
  percent integer not null check (percent between 0 and 100),
  total integer not null default 0,
  good integer not null default 0,
  best integer not null default 0,
  turns jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists scores_user_lesson on public.scores (user_id, lesson_id);

alter table public.admins enable row level security;
alter table public.lessons enable row level security;
alter table public.scores enable row level security;

drop policy if exists "admins see own row" on public.admins;
create policy "admins see own row" on public.admins
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "demo read lessons" on public.lessons;
drop policy if exists "demo write lessons" on public.lessons;
drop policy if exists "anyone reads published lessons" on public.lessons;
drop policy if exists "admins insert lessons" on public.lessons;
drop policy if exists "admins update lessons" on public.lessons;
drop policy if exists "admins delete lessons" on public.lessons;
create policy "anyone reads published lessons" on public.lessons
  for select to anon, authenticated using (published or public.is_admin());
create policy "admins insert lessons" on public.lessons
  for insert to authenticated with check (public.is_admin());
create policy "admins update lessons" on public.lessons
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins delete lessons" on public.lessons
  for delete to authenticated using (public.is_admin());

drop policy if exists "users read own scores" on public.scores;
drop policy if exists "users add own scores" on public.scores;
drop policy if exists "users delete own scores" on public.scores;
create policy "users read own scores" on public.scores
  for select to authenticated using (user_id = auth.uid());
create policy "users add own scores" on public.scores
  for insert to authenticated with check (user_id = auth.uid());
create policy "users delete own scores" on public.scores
  for delete to authenticated using (user_id = auth.uid());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audio', 'audio', false, 52428800, array['audio/*'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "demo read audio" on storage.objects;
drop policy if exists "demo upload audio" on storage.objects;
drop policy if exists "anyone reads published audio" on storage.objects;
drop policy if exists "admins upload audio" on storage.objects;
drop policy if exists "admins update audio" on storage.objects;
drop policy if exists "admins delete audio" on storage.objects;
create policy "anyone reads published audio" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'audio' and (
      public.is_admin() or exists (
        select 1 from public.lessons l
        where l.published and (l.backing ->> 'audioId' = storage.objects.name or l.teacher ->> 'audioId' = storage.objects.name)
      )
    )
  );
create policy "admins upload audio" on storage.objects
  for insert to authenticated with check (bucket_id = 'audio' and public.is_admin());
create policy "admins update audio" on storage.objects
  for update to authenticated using (bucket_id = 'audio' and public.is_admin());
create policy "admins delete audio" on storage.objects
  for delete to authenticated using (bucket_id = 'audio' and public.is_admin());

insert into public.lessons (id, title, key, bpm, style, trade, seed, turns, created_at) values
  ('shuffle-in-a', 'Shuffle in A', 'A', 96, 'Blues', 4, 101, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, '2026-12-01T00:00:00.000Z'::timestamptz),
  ('texas-strut', 'Texas strut', 'E', 116, 'Blues', 2, 118, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, '2026-12-01T00:01:00.000Z'::timestamptz),
  ('late-night', 'Late night', 'C', 72, 'Jazz', 4, 135, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, '2026-12-01T00:02:00.000Z'::timestamptz),
  ('sunday-turn', 'Sunday turn', 'G', 84, 'Gospel', 8, 152, '["T","T","T","T","T","T","T","T","Y","Y","Y","Y","Y","Y","Y","Y","T","T","T","T","T","T","T","T"]'::jsonb, '2026-12-01T00:03:00.000Z'::timestamptz)
on conflict (id) do nothing;
