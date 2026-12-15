const DB_NAME = 'jam-takes'

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('jams', { keyPath: 'id' })
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run(mode, action) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('jams', mode)
    const request = action(tx.objectStore('jams'))
    tx.oncomplete = () => resolve(request.result)
    tx.onerror = () => reject(tx.error)
  })
}

export const saveJam = async (jam) => {
  const saved = { id: crypto.randomUUID(), createdAt: new Date().toISOString(), ...jam }
  await run('readwrite', (store) => store.put(saved))
  return saved
}

export const listJams = async () => {
  const jams = await run('readonly', (store) => store.getAll())
  return jams.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const deleteJam = (id) => run('readwrite', (store) => store.delete(id))
