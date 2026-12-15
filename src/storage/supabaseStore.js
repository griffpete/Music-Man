import { createClient } from '@supabase/supabase-js'

const BUCKET = 'audio'
const DEVICE_KEY = 'fours-device'

const deviceId = () => {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

const LESSON_FIELDS = ['id', 'title', 'key', 'bpm', 'style', 'form', 'scale', 'trade', 'choruses', 'level', 'path', 'mode', 'notes', 'seed', 'turns', 'backing', 'teacher', 'published', 'position']

const toRow = (lesson) => ({
  ...Object.fromEntries(LESSON_FIELDS.map((field) => [field, lesson[field]])),
  updated_at: new Date().toISOString(),
})

const fromRow = (row) => ({
  ...Object.fromEntries(LESSON_FIELDS.map((field) => [field, row[field]])),
  createdAt: row.created_at,
})

const toGenreRow = (genre) => ({
  id: genre.id,
  name: genre.name,
  tagline: genre.tagline,
  icon: genre.icon,
  color: genre.color,
  shade: genre.shade,
  image: genre.image,
  credit: genre.credit,
  credit_url: genre.creditUrl,
  units: genre.units,
  position: genre.position,
})

const fromGenreRow = (row) => ({
  id: row.id,
  name: row.name,
  tagline: row.tagline,
  icon: row.icon || '',
  color: row.color,
  shade: row.shade,
  image: row.image,
  credit: row.credit,
  creditUrl: row.credit_url,
  units: row.units,
  position: row.position,
})

const fromScoreRow = (row) => ({
  id: row.id,
  lessonId: row.lesson_id,
  percent: row.percent,
  overall: row.overall ?? row.percent,
  grade: row.grade,
  xp: row.xp ?? 0,
  breakdown: row.breakdown || {},
  seconds: row.seconds ?? 0,
  key: row.key,
  bpm: row.bpm,
  total: row.total,
  good: row.good,
  best: row.best,
  turns: row.turns,
  createdAt: row.created_at,
})

export function createSupabaseStore(url, anonKey) {
  const supabase = createClient(url, anonKey)

  const check = ({ data, error }) => {
    if (error) throw error
    return data
  }

  return {
    name: 'supabase',
    async listLessons() {
      const rows = check(await supabase.from('lessons').select('*').order('created_at', { ascending: true }))
      return rows.map(fromRow)
    },
    async saveLesson(lesson) {
      check(await supabase.from('lessons').upsert(toRow(lesson)))
    },
    async deleteLesson(id) {
      check(await supabase.from('lessons').delete().eq('id', id))
    },
    async listGenres() {
      const rows = check(await supabase.from('genres').select('*').order('position', { ascending: true }))
      return rows.map(fromGenreRow)
    },
    async saveGenre(genre) {
      const row = toGenreRow(genre)
      const { error } = await supabase.from('genres').upsert(row)
      if (error && /icon/.test(error.message)) {
        delete row.icon
        check(await supabase.from('genres').upsert(row))
      } else if (error) {
        throw error
      }
    },
    async deleteGenre(id) {
      check(await supabase.from('genres').delete().eq('id', id))
    },
    async saveAudio(blob) {
      const type = blob.type.split(';')[0].trim() || 'audio/webm'
      const contentType = type.startsWith('audio/') ? type : `audio/${type.split('/')[1] || 'webm'}`
      const extension = { 'audio/mpeg': 'mp3', 'audio/x-m4a': 'm4a', 'audio/mp4': 'm4a', 'audio/wav': 'wav', 'audio/x-wav': 'wav' }[contentType] || contentType.split('/')[1]
      const path = `${crypto.randomUUID()}.${extension}`
      const file = new Blob([blob], { type: contentType })
      check(await supabase.storage.from(BUCKET).upload(path, file, { contentType }))
      return path
    },
    async loadAudio(path) {
      return check(await supabase.storage.from(BUCKET).download(path))
    },
    async saveScore(score) {
      const row = check(
        await supabase
          .from('scores')
          .insert({
            device_id: deviceId(),
            lesson_id: score.lessonId,
            percent: score.percent,
            overall: score.overall,
            grade: score.grade,
            xp: score.xp,
            breakdown: score.breakdown,
            seconds: score.seconds,
            key: score.key,
            bpm: score.bpm,
            total: score.total,
            good: score.good,
            best: score.best,
            turns: score.turns,
          })
          .select()
          .single(),
      )
      return fromScoreRow(row)
    },
    async listScores() {
      const rows = check(await supabase.from('scores').select('*').eq('device_id', deviceId()).order('created_at', { ascending: false }).limit(500))
      return rows.map(fromScoreRow)
    },
  }
}
