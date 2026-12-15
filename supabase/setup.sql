drop policy if exists "demo read audio" on storage.objects;
drop policy if exists "demo upload audio" on storage.objects;
drop policy if exists "demo update audio" on storage.objects;
drop policy if exists "demo delete audio" on storage.objects;
drop policy if exists "anyone reads published audio" on storage.objects;
drop policy if exists "admins upload audio" on storage.objects;
drop policy if exists "admins update audio" on storage.objects;
drop policy if exists "admins delete audio" on storage.objects;
drop function if exists public.is_admin() cascade;
drop table if exists public.admins;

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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.lessons drop column if exists created_by;

create table if not exists public.scores (
  id uuid primary key default gen_random_uuid(),
  device_id text,
  lesson_id text not null references public.lessons (id) on delete cascade,
  percent integer not null check (percent between 0 and 100),
  total integer not null default 0,
  good integer not null default 0,
  best integer not null default 0,
  turns jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.scores add column if not exists device_id text;
alter table public.scores drop column if exists user_id;
drop index if exists public.scores_user_lesson;
create index if not exists scores_device_lesson on public.scores (device_id, lesson_id);

drop policy if exists "demo read lessons" on public.lessons;
drop policy if exists "demo write lessons" on public.lessons;
drop policy if exists "anyone reads published lessons" on public.lessons;
drop policy if exists "admins insert lessons" on public.lessons;
drop policy if exists "admins update lessons" on public.lessons;
drop policy if exists "admins delete lessons" on public.lessons;
drop policy if exists "users read own scores" on public.scores;
drop policy if exists "users add own scores" on public.scores;
drop policy if exists "users delete own scores" on public.scores;
drop policy if exists "demo scores" on public.scores;

alter table public.lessons enable row level security;
alter table public.scores enable row level security;

create policy "demo write lessons" on public.lessons
  for all to anon, authenticated using (true) with check (true);
create policy "demo scores" on public.scores
  for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audio', 'audio', false, 52428800, array['audio/*'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "demo read audio" on storage.objects
  for select to anon, authenticated using (bucket_id = 'audio');
create policy "demo upload audio" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'audio');
create policy "demo update audio" on storage.objects
  for update to anon, authenticated using (bucket_id = 'audio');
create policy "demo delete audio" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'audio');

insert into public.lessons (id, title, key, bpm, style, trade, seed, turns, created_at) values
  ('shuffle-in-a', 'Shuffle in A', 'A', 96, 'Blues', 4, 101, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, '2026-12-01T00:00:00.000Z'::timestamptz),
  ('texas-strut', 'Texas strut', 'E', 116, 'Blues', 2, 118, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, '2026-12-01T00:01:00.000Z'::timestamptz),
  ('late-night', 'Late night', 'C', 72, 'Jazz', 4, 135, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, '2026-12-01T00:02:00.000Z'::timestamptz),
  ('sunday-turn', 'Sunday turn', 'G', 84, 'Gospel', 8, 152, '["T","T","T","T","T","T","T","T","Y","Y","Y","Y","Y","Y","Y","Y","T","T","T","T","T","T","T","T"]'::jsonb, '2026-12-01T00:03:00.000Z'::timestamptz)
on conflict (id) do nothing;
