# Jam with Hunter

Trade solos with a teacher over a backing band. The teacher plays, then the student answers. The app listens and scores how many of the student's notes land in key.

## Look

Forest (light, Manrope) is the default. The sun/moon button in the top bar switches to Midnight (dark, Geist). The choice is saved per browser.

## Run it

```bash
npm install
npm run dev
npm test
```

## Screens

| Route | What it does |
| --- | --- |
| `/` | Learn: pick a path in the sidebar (Blues, Rock, Jazz, Funk), see unit progress and a Continue button, then a winding circle path per unit with stars, locks and the genre's icon |
| `/genres` | Every genre as a card with progress, stars, sessions and a jump back in button |
| `/lesson/:id` | Hunter's note, the scale on the neck, the changes with target notes, and your score history |
| `/play/:id` | Play-along. The band is just drums and bass for both turns. Hunter's melody plays on top on his turns, shown as a scrolling guitar tab, then the band keeps going alone for yours. Tempo, Hunter on or muted, Record, Jam or Listen, and a fretboard that lights up the current chord's tones |
| `/score` | Stars and a celebration, your recording to play back or save, grade, XP, scores for each skill, coach tips, the notes from each turn, and a replay of your take |
| `/jams` | Every recorded jam, saved in this browser, with play, download and delete. Each lesson page also lists its own jams |
| `/progress` | Streak, XP, level, progress by genre, score chart, skill averages, achievements and recent runs |
| `/studio` | Admin only. Path builder: pick or create a genre (name, tagline, color, photo), drag lessons between units, rename and reorder units, add lessons in place, and preview the path as a new student sees it |
| `/studio/:id` | Admin only. Lesson editor: key, tempo, unit, form, feel, scale, mode, genre, a note to students, who plays which bar, and the band and Hunter audio |

Genre photos are hotlinked from Unsplash and credited on the Learn page. If one fails to load, the genre's letter shows instead.

Switch between User and Admin from the button in the top right. Admin adds Studio to the menu. There is no login yet, so anyone can switch.

## Music

Defined in `src/music/theory.js`:

- **Forms:** 12-bar blues, jazz blues, minor blues, ii–V–I and a minor vamp
- **Feels:** shuffle, swing, funk and rock
- **Scales:** minor blues, minor pentatonic, major blues, mixolydian, dorian and major
- **Modes:** Trade, where you answer Hunter, and Echo, where you play his phrase back

Scoring looks at note choice (scale plus the current chord), chord tones on beats 1 and 3, timing against the groove's grid, space, range and, in Echo mode, how closely you matched Hunter. The result is an overall grade from S to D, XP, and two coach tips.

## Audio

- With no uploaded audio, `src/audio/engine.js` synthesizes the band (drums, walking bass and chord stabs) for any key and tempo.
- Recordings start with a one-bar count-in. The count-in length is stored as `offset` so playback lines up on bar 1.
- `src/audio/pitch.js` detects pitch by autocorrelation. It is used live on the mic during the student's turns and offline to turn Hunter's recorded lines into notes on screen.

## Storage

`src/storage/index.js` chooses the backend:

- **Supabase** when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set
- **Browser IndexedDB** otherwise

Either backend can be swapped for another one that implements the same methods: `listLessons`, `saveLesson`, `deleteLesson`, `saveAudio`, `loadAudio`, `saveScore` and `listScores`.

### Supabase setup

1. In the SQL editor, run `supabase/setup.sql`. It creates or upgrades the `lessons` and `scores` tables and the `audio` bucket, and loads the nine starter lessons. You can run it again safely.
2. In Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key), then redeploy.

The project values are in `.env.example`.

**Demo mode: there is no login.** Anyone with the site can edit lessons, upload audio and read scores. Scores are tied to a random ID stored in each browser. Before real users arrive, add Supabase auth and replace the open `demo` policies in `setup.sql` with admin-only writes and per-user scores.

Never put the `service_role` key in this app or in Vercel env vars that start with `VITE_`.
