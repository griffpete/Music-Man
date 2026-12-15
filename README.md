# fours

Trade solos with a teacher over a backing band. The teacher plays, then the student answers. The app listens and scores how many of the student's notes land in key.

## Run it

```bash
npm install
npm run dev
npm test
```

## Screens

| Route | What it does |
| --- | --- |
| `/` | Lesson library |
| `/play/:id` | Play-along with the chord readout, whose turn it is, a live note lane and the scale box on the fretboard |
| `/score` | Score after a run, broken down by turn |
| `/studio` | Lesson builder for Hunter: key, tempo, feel, who plays which bars, and the band and teacher audio (generated, uploaded or recorded) |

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

1. In the SQL editor, run `supabase/setup.sql`. It creates the `lessons` and `scores` tables, the `audio` bucket and the four starter lessons. You can run it again safely.
2. In Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key), then redeploy.

The project values are in `.env.example`.

**Demo mode: there is no login.** Anyone with the site can edit lessons, upload audio and read scores. Scores are tied to a random ID stored in each browser. Before real users arrive, add Supabase auth and replace the open `demo` policies in `setup.sql` with admin-only writes and per-user scores.

Never put the `service_role` key in this app or in Vercel env vars that start with `VITE_`.
