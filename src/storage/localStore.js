const DB_NAME = 'fours'
const VERSION = 3

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains('lessons')) db.createObjectStore('lessons', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('audio')) db.createObjectStore('audio')
      if (!db.objectStoreNames.contains('scores')) db.createObjectStore('scores', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('genres')) db.createObjectStore('genres', { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run(storeName, mode, action) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    const request = action(tx.objectStore(storeName))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = () => reject(tx.error)
  })
}

export const localStore = {
  name: 'browser',
  listLessons: () => run('lessons', 'readonly', (store) => store.getAll()),
  saveLesson: (lesson) => run('lessons', 'readwrite', (store) => store.put(lesson)),
  deleteLesson: (id) => run('lessons', 'readwrite', (store) => store.delete(id)),
  listGenres: () => run('genres', 'readonly', (store) => store.getAll()),
  saveGenre: (genre) => run('genres', 'readwrite', (store) => store.put(genre)),
  deleteGenre: (id) => run('genres', 'readwrite', (store) => store.delete(id)),
  async saveAudio(blob) {
    const id = crypto.randomUUID()
    await run('audio', 'readwrite', (store) => store.put(blob, id))
    return id
  },
  loadAudio: (id) => run('audio', 'readonly', (store) => store.get(id)),
  async saveScore(score) {
    const saved = { ...score, id: crypto.randomUUID(), createdAt: new Date().toISOString() }
    await run('scores', 'readwrite', (store) => store.put(saved))
    return saved
  },
  listScores: () => run('scores', 'readonly', (store) => store.getAll()),
}
