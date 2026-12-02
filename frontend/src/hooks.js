import { useCallback, useEffect, useState } from 'react'

/*
 * Screen routing through the URL hash, so the phone/browser Back button
 * returns to the previous screen instead of leaving the app.
 *   #/                 home
 *   #/step/<stepId>    a ceremony step
 *   #/file/<fileId>    a single file
 *   #/type/<category>  all files of one type (audio, video, …)
 *   #/recordings       the priest's own recordings
 */
function parseHash() {
  const [, screen, ...rest] = window.location.hash.replace(/^#/, '').split('/')
  const id = rest.length ? decodeURIComponent(rest.join('/')) : null
  if (['step', 'file', 'type'].includes(screen) && id) return { screen, id }
  if (screen === 'recordings') return { screen, id: null }
  return { screen: 'home', id: null }
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash)

  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((screen, id) => {
    if (screen === 'home') window.location.hash = '/'
    else window.location.hash = id ? `/${screen}/${encodeURIComponent(id)}` : `/${screen}`
  }, [])

  return [route, navigate]
}

/* State that survives a page refresh or closing the browser. */
export function useStoredState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = window.localStorage.getItem(key)
      return saved === null ? initialValue : JSON.parse(saved)
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage can be unavailable (private mode); the app still works without it.
    }
  }, [key, value])

  return [value, setValue]
}

/* Keeps the screen from dimming or locking while a step is open. */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return undefined
    let lock = null
    let cancelled = false

    const request = async () => {
      try {
        lock = await navigator.wakeLock.request('screen')
        if (cancelled) lock.release()
      } catch {
        // Not allowed (e.g. battery saver or not served over https) — ignore quietly.
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') request()
    }

    request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [active])
}

/* Full-screen reading toggle; `supported` is false on iPhones, which don't allow it. */
export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement))
  const supported = Boolean(document.documentElement.requestFullscreen)

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const toggle = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else document.documentElement.requestFullscreen().catch(() => {})
  }, [])

  return { supported, isFullscreen, toggle }
}
