const byOrder = (a, b) =>
  a.level - b.level || (a.position ?? 1e6) - (b.position ?? 1e6) || String(a.createdAt).localeCompare(String(b.createdAt))

export function tidy(lessons, units = {}) {
  const sorted = [...lessons].sort(byOrder)
  const levels = [...new Set(sorted.map((l) => l.level))]
  const renumber = Object.fromEntries(levels.map((level, i) => [level, i + 1]))
  const counts = {}
  const placed = sorted.map((lesson) => {
    const level = renumber[lesson.level]
    const position = (counts[level] = (counts[level] ?? -1) + 1)
    return { ...lesson, level, position }
  })
  const names = {}
  Object.entries(units).forEach(([level, name]) => {
    const next = renumber[level]
    if (next && name) names[next] = name
  })
  return { lessons: placed, units: names }
}

export function moveLesson(lessons, id, level, index) {
  const moving = lessons.find((l) => l.id === id)
  if (!moving) return lessons
  const target = lessons.filter((l) => l.level === level && l.id !== id).sort(byOrder)
  const from = lessons.filter((l) => l.level === level).sort(byOrder).findIndex((l) => l.id === id)
  const at = from !== -1 && from < index ? index - 1 : index
  target.splice(Math.max(0, Math.min(at, target.length)), 0, { ...moving, level })
  const placed = target.map((l, position) => ({ ...l, level, position }))
  return [...lessons.filter((l) => l.level !== level && l.id !== id), ...placed]
}

export function swapUnits(lessons, units, a, b) {
  const swap = (level) => (level === a ? b : level === b ? a : level)
  return {
    lessons: lessons.map((l) => ({ ...l, level: swap(l.level) })),
    units: Object.fromEntries(Object.entries(units).map(([level, name]) => [swap(Number(level)), name])),
  }
}

export const changed = (before, after) => {
  const old = Object.fromEntries(before.map((l) => [l.id, l]))
  return after.filter((l) => !old[l.id] || old[l.id].level !== l.level || old[l.id].position !== l.position || old[l.id].path !== l.path)
}
