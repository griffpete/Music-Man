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
| `/account` | Sign in or create an account |

## Audio

- With no uploaded audio, `src/audio/engine.js` synthesizes the band (drums, walking bass and chord stabs) for any key and tempo.
- Recordings start with a one-bar count-in. The count-in length is stored as `offset` so playback lines up on bar 1.
- `src/audio/pitch.js` detects pitch by autocorrelation. It is used live on the mic during the student's turns and offline to turn Hunter's recorded lines into notes on screen.

## Storage

`src/storage/index.js` chooses the backend:

- **Supabase** when both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set
- **Browser IndexedDB** otherwise. Everyone counts as an admin, which is handy for local work.

Either backend can be swapped for another one that implements the same methods: `getSession`, `onAuthChange`, `signIn`, `signUp`, `signOut`, `listLessons`, `saveLesson`, `deleteLesson`, `saveAudio`, `loadAudio`, `saveScore` and `listScores`.

### Supabase setup

1. In the SQL editor, run `supabase/setup.sql`. It creates the `lessons`, `scores` and `admins` tables, a private `audio` bucket, the row level security policies and the four starter lessons.
2. Create Hunter's login under Authentication › Users › Add user.
3. Put his email into `supabase/make-admin.sql` and run that file.
4. In Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key), then redeploy.

The project values are in `.env.example`. The publishable key is meant to ship in the browser. Row level security protects the data:

| Who | Can do |
| --- | --- |
| Anyone | Read published lessons and the audio those lessons use |
| Admins (anyone listed in `admins`) | Create, edit and delete lessons, and upload audio |
| Signed-in users | Read and write only their own scores |

Never put the `service_role` key in this app or in Vercel env vars that start with `VITE_`.
