import { useCallback, useEffect, useState } from 'react'
import { deleteJam, listJams } from '../storage/jams.js'

export function useJams(lessonId) {
  const [jams, setJams] = useState(null)

  useEffect(() => {
    let alive = true
    listJams()
      .then((list) => alive && setJams(lessonId ? list.filter((j) => j.lessonId === lessonId) : list))
      .catch(() => alive && setJams([]))
    return () => {
      alive = false
    }
  }, [lessonId])

  const remove = useCallback(async (id) => {
    await deleteJam(id)
    setJams((list) => list.filter((j) => j.id !== id))
  }, [])

  return { jams, remove }
}
