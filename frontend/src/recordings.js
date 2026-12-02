/*
 * Voice recordings made by the priest, stored inside this browser on this device
 * (IndexedDB). They stay after closing the browser, but are NOT copied to other
 * devices — use "Save to phone" to keep a permanent copy.
 */
import { useCallback, useEffect, useState } from 'react'

const DB_NAME = 'vivah-recordings'
const STORE = 'recordings'
const CHANGED = 'vivah-recordings-changed'

let dbPromise = null

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore(STORE, { keyPath: 'id' })
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
    // Ask the browser not to clear our data when the phone is low on space.
    navigator.storage?.persist?.().catch(() => {})
  }
  return dbPromise
}

async function run(mode, action) {
  const db = await openDb()
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, mode)
    const result = action(transaction.objectStore(STORE))
    transaction.oncomplete = () => resolve(result?.result)
    transaction.onerror = () => reject(transaction.error)
    transaction.onabort = () => reject(transaction.error)
  })
}

function announce() {
  window.dispatchEvent(new Event(CHANGED))
}

export async function listRecordings() {
  const all = (await run('readonly', (store) => store.getAll())) || []
  return all.sort((left, right) => right.createdAt - left.createdAt)
}

export async function saveRecording({ blob, name, stepId, duration }) {
  const recording = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name,
    stepId: stepId || null,
    duration,
    type: blob.type,
    blob,
    createdAt: Date.now(),
  }
  await run('readwrite', (store) => store.put(recording))
  announce()
  return recording
}

export async function renameRecording(recording, name) {
  await run('readwrite', (store) => store.put({ ...recording, name }))
  announce()
}

export async function deleteRecording(id) {
  await run('readwrite', (store) => store.delete(id))
  announce()
}

/* Live list of recordings; pass a stepId to get only that step's recordings. */
export function useRecordings(stepId) {
  const [state, setState] = useState({ status: 'loading', items: [] })

  const load = useCallback(() => {
    listRecordings()
      .then((items) => setState({
        status: 'ready',
        items: stepId === undefined ? items : items.filter((item) => item.stepId === stepId),
      }))
      .catch(() => setState({ status: 'error', items: [] }))
  }, [stepId])

  useEffect(() => {
    load()
    window.addEventListener(CHANGED, load)
    return () => window.removeEventListener(CHANGED, load)
  }, [load])

  return state
}

export function formatDuration(seconds) {
  const safe = Math.max(0, Math.round(seconds || 0))
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`
}

export function fileExtensionFor(type) {
  if (type.includes('mp4')) return 'm4a'
  if (type.includes('ogg')) return 'ogg'
  return 'webm'
}
