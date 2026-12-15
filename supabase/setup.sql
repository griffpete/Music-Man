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
  style text not null default 'shuffle',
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
alter table public.lessons add column if not exists form text not null default 'blues12';
alter table public.lessons add column if not exists scale text not null default 'minorBlues';
alter table public.lessons add column if not exists choruses integer not null default 2;
alter table public.lessons add column if not exists level integer not null default 1;
alter table public.lessons add column if not exists path text not null default 'blues';
alter table public.lessons add column if not exists mode text not null default 'trade';
alter table public.lessons add column if not exists notes text not null default '';
alter table public.lessons add column if not exists position integer;

create table if not exists public.genres (
  id text primary key,
  name text not null,
  tagline text not null default '',
  color text not null default '#2f6fed',
  shade text not null default '#1f53c0',
  image text not null default '',
  credit text not null default '',
  credit_url text not null default '',
  units jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.genres add column if not exists icon text not null default '';

update public.lessons set style = case style when 'Blues' then 'shuffle' when 'Jazz' then 'swing' when 'Gospel' then 'shuffle' when 'Funk' then 'funk' else style end;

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
alter table public.scores add column if not exists overall integer;
alter table public.scores add column if not exists grade text;
alter table public.scores add column if not exists xp integer not null default 0;
alter table public.scores add column if not exists breakdown jsonb not null default '{}'::jsonb;
alter table public.scores add column if not exists seconds integer not null default 0;
alter table public.scores add column if not exists key text;
alter table public.scores add column if not exists bpm integer;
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
drop policy if exists "demo genres" on public.genres;

alter table public.lessons enable row level security;
alter table public.scores enable row level security;
alter table public.genres enable row level security;

create policy "demo write lessons" on public.lessons
  for all to anon, authenticated using (true) with check (true);
create policy "demo scores" on public.scores
  for all to anon, authenticated using (true) with check (true);
create policy "demo genres" on public.genres
  for all to anon, authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('audio', 'audio', false, 52428800, array['audio/*', 'audio/webm', 'audio/mp4', 'audio/x-m4a', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/aac'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "demo read audio" on storage.objects
  for select to anon, authenticated using (bucket_id = 'audio');
create policy "demo upload audio" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'audio');
create policy "demo update audio" on storage.objects
  for update to anon, authenticated using (bucket_id = 'audio');
create policy "demo delete audio" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'audio');

update public.lessons set path = case when style = 'rock' then 'rock' else 'funk' end where path = 'groove';

insert into public.lessons (id, title, key, bpm, style, form, scale, trade, choruses, level, path, mode, notes, seed, turns, published, created_at) values
  ('shuffle-in-a', 'Shuffle in A', 'A', 92, 'shuffle', 'blues12', 'minorPent', 4, 2, 1, 'blues', 'trade', 'Five notes, one box. Answer me with short phrases and land on A when your turn ends.', 101, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:00:00.000Z'::timestamptz),
  ('echo-the-master', 'Echo the master', 'A', 84, 'shuffle', 'blues12', 'minorPent', 2, 2, 1, 'blues', 'echo', 'I play two bars, you play them back. Same box, ears first.', 118, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:01:00.000Z'::timestamptz),
  ('texas-strut', 'Texas strut', 'A', 108, 'shuffle', 'blues12', 'minorBlues', 2, 2, 2, 'blues', 'trade', 'Same box, one new note. Add the Eb and let it rub.', 135, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:02:00.000Z'::timestamptz),
  ('blue-note-echo', 'Blue note echo', 'A', 96, 'shuffle', 'blues12', 'minorBlues', 2, 2, 2, 'blues', 'echo', 'Copy where I put the blue note. Pass through it, never park on it.', 152, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:03:00.000Z'::timestamptz),
  ('slow-burn', 'Slow burn', 'E', 66, 'shuffle', 'blues12', 'minorPent', 4, 2, 3, 'blues', 'trade', 'New key, same shape. Open E, slow, every note counts.', 169, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:04:00.000Z'::timestamptz),
  ('e-shuffle-echo', 'E shuffle echo', 'E', 100, 'shuffle', 'blues12', 'minorPent', 2, 2, 3, 'blues', 'echo', 'Open string licks. Copy them, then make them yours.', 186, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:05:00.000Z'::timestamptz),
  ('sweet-side', 'Sweet side', 'G', 84, 'shuffle', 'blues12', 'majorPent', 4, 2, 4, 'blues', 'trade', 'Major pentatonic. Same shape, three frets down, and suddenly it smiles.', 203, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:06:00.000Z'::timestamptz),
  ('highway', 'Highway', 'E', 128, 'rock', 'blues12', 'minorPent', 4, 2, 1, 'rock', 'trade', 'Big, simple, loud. Bend into the root and hold it.', 220, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:07:00.000Z'::timestamptz),
  ('power-echo', 'Power echo', 'E', 120, 'rock', 'blues12', 'minorPent', 2, 2, 1, 'rock', 'echo', 'Copy my riff, then make it louder.', 237, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:08:00.000Z'::timestamptz),
  ('arena', 'Arena', 'A', 136, 'rock', 'vamp', 'minorPent', 2, 4, 2, 'rock', 'trade', 'Up to A. Two chords, a stadium of people. Short hooks they can sing back.', 254, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:09:00.000Z'::timestamptz),
  ('night-drive', 'Night drive', 'A', 112, 'rock', 'blues12', 'minorBlues', 4, 2, 3, 'rock', 'trade', 'Add the blue note and let it scream.', 271, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:10:00.000Z'::timestamptz),
  ('late-night', 'Late night', 'C', 120, 'swing', 'jazzBlues', 'mixolydian', 4, 2, 1, 'jazz', 'trade', 'Jazz blues. Hit the 3rd of every chord the moment it changes.', 288, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:11:00.000Z'::timestamptz),
  ('bebop-echo', 'Bebop echo', 'C', 126, 'swing', 'jazzBlues', 'mixolydian', 2, 2, 1, 'jazz', 'echo', 'Bebop lines are a language. Repeat after me.', 305, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:12:00.000Z'::timestamptz),
  ('minor-mood', 'Minor mood', 'D', 132, 'swing', 'minorBlues', 'dorian', 4, 2, 2, 'jazz', 'trade', 'Minor blues. The 6th of dorian is your secret color.', 322, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:13:00.000Z'::timestamptz),
  ('two-five-one', 'Two five one', 'Bb', 140, 'swing', 'iiVI', 'major', 4, 3, 3, 'jazz', 'trade', 'Outline each chord. Target the 3rds: Eb over Cm7, A over F7, D over Bbmaj7.', 339, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:14:00.000Z'::timestamptz),
  ('pocket-check', 'Pocket check', 'E', 98, 'funk', 'vamp', 'minorPent', 2, 4, 1, 'funk', 'trade', 'Funk is rhythm first. Short, percussive notes, right in the pocket.', 356, '["T","T","Y","Y","T","T","Y","Y","T","T","Y","Y","T","T","Y","Y"]'::jsonb, true, '2026-12-01T00:15:00.000Z'::timestamptz),
  ('sixteenths', 'Sixteenths', 'E', 104, 'funk', 'vamp', 'minorPent', 1, 4, 1, 'funk', 'echo', 'One bar each. Copy my rhythm before you worry about notes.', 373, '["T","Y","T","Y","T","Y","T","Y","T","Y","T","Y","T","Y","T","Y"]'::jsonb, true, '2026-12-01T00:16:00.000Z'::timestamptz),
  ('strut', 'Strut', 'E', 100, 'funk', 'vamp', 'dorian', 4, 4, 2, 'funk', 'trade', 'Same key, two new notes. The 6th makes it funky.', 390, '["T","T","T","T","Y","Y","Y","Y","T","T","T","T","Y","Y","Y","Y"]'::jsonb, true, '2026-12-01T00:17:00.000Z'::timestamptz)
on conflict (id) do update set
  title = excluded.title,
  key = excluded.key,
  bpm = excluded.bpm,
  style = excluded.style,
  form = excluded.form,
  scale = excluded.scale,
  trade = excluded.trade,
  choruses = excluded.choruses,
  level = excluded.level,
  path = excluded.path,
  mode = excluded.mode,
  notes = excluded.notes,
  seed = excluded.seed,
  turns = excluded.turns,
  published = excluded.published;

insert into public.genres (id, name, tagline, color, shade, image, credit, credit_url, position) values
  ('blues', 'Blues', 'Where every guitarist starts', '#2f6fed', '#1f53c0', 'https://images.unsplash.com/photo-1499314722718-0827eb4deb71?auto=format&fit=crop&w=480&h=480&q=70', 'César Guadarrama Cantú', 'https://unsplash.com/photos/man-playing-saxophone-1FlHdAg6Mzs', 0),
  ('rock', 'Rock', 'Big riffs, bigger bends', '#e5484d', '#b8363a', 'https://images.unsplash.com/photo-1500223549-887be537a3a2?auto=format&fit=crop&w=480&h=480&q=70', 'Harry Knight', 'https://unsplash.com/photos/OYjRGPStC5w', 1),
  ('jazz', 'Jazz', 'Speak the language of the changes', '#7c4dcc', '#5f37a6', 'https://images.unsplash.com/photo-1490915829216-3f2347b1e830?auto=format&fit=crop&w=480&h=480&q=70', 'AJ Garcia', 'https://unsplash.com/photos/greyscale-photo-of-man-playing-electric-guitar-on-stage-Io89_xzWFp0', 2),
  ('funk', 'Funk', 'Rhythm first, always', '#e08a00', '#b56f00', 'https://images.unsplash.com/photo-1512404871764-1cf03a297841?auto=format&fit=crop&w=480&h=480&q=70', 'Andy Lee', 'https://unsplash.com/photos/man-playing-as-electric-bass-guitar-FuDKEwFLsQU', 3)
on conflict (id) do nothing;

update public.genres set icon = case id when 'blues' then 'guitar' when 'rock' then 'bolt' when 'jazz' then 'sax' when 'funk' then 'disco' else 'note' end where icon = '';
