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

const toRow = (lesson) => ({
  id: lesson.id,
  title: lesson.title,
  key: lesson.key,
  bpm: lesson.bpm,
  style: lesson.style,
  trade: lesson.trade,
  seed: lesson.seed,
  turns: lesson.turns,
  backing: lesson.backing,
  teacher: lesson.teacher,
  published: lesson.published ?? true,
  updated_at: new Date().toISOString(),
})

const fromRow = (row) => ({
  id: row.id,
  title: row.title,
  key: row.key,
  bpm: row.bpm,
  style: row.style,
  trade: row.trade,
  seed: row.seed,
  turns: row.turns,
  backing: row.backing,
  teacher: row.teacher,
  published: row.published,
  createdAt: row.created_at,
})

const fromScoreRow = (row) => ({
  id: row.id,
  lessonId: row.lesson_id,
  percent: row.percent,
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
    async saveAudio(blob) {
      const extension = (blob.type.split('/')[1] || 'webm').split(';')[0]
      const path = `${crypto.randomUUID()}.${extension}`
      check(await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || 'audio/webm' }))
      return path
    },
    async loadAudio(path) {
      return check(await supabase.storage.from(BUCKET).download(path))
    },
    async saveScore(score) {
      const row = check(
        await supabase
          .from('scores')
          .insert({ device_id: deviceId(), lesson_id: score.lessonId, percent: score.percent, total: score.total, good: score.good, best: score.best, turns: score.turns })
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
