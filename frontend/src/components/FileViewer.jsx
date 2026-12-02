import { useEffect, useRef, useState } from 'react'

const textExtensions = new Set(['txt', 'md', 'markdown'])

function Notice({ tone = 'info', title, children }) {
  return (
    <div className={`notice notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <strong>{title}</strong>
      {children && <p>{children}</p>}
    </div>
  )
}

function TextDocument({ item }) {
  const [state, setState] = useState({ url: null, text: '', status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetch(item.url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('not found')
        return response.text()
      })
      .then((text) => setState({ url: item.url, text, status: 'ready' }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ url: item.url, text: '', status: 'error' })
      })
    return () => controller.abort()
  }, [item.url])

  const current = state.url === item.url ? state : { status: 'loading' }
  if (current.status === 'loading') return <p className="loading">Opening text…</p>
  if (current.status === 'error') {
    return <Notice tone="error" title="This text could not be opened.">Please refresh the page and try again.</Notice>
  }
  if (!current.text.trim()) return <Notice title="This text file is empty." />
  return <div className="reading-text">{current.text}</div>
}

const SPEEDS = [
  { value: 0.75, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 1.25, label: 'Fast' },
]

function PlayableMedia({ item }) {
  const [failedUrl, setFailedUrl] = useState(null)
  const [speed, setSpeed] = useState(1)
  const [repeat, setRepeat] = useState(false)
  const mediaRef = useRef(null)

  // Keep the chosen speed even after the file (re)loads.
  useEffect(() => {
    const media = mediaRef.current
    if (!media) return undefined
    const apply = () => { media.playbackRate = speed }
    apply()
    media.addEventListener('loadedmetadata', apply)
    return () => media.removeEventListener('loadedmetadata', apply)
  }, [speed, item.url])

  if (failedUrl === item.url) {
    return (
      <Notice tone="error" title={`This ${item.category} cannot be played on this device.`}>
        Try opening the app in Google Chrome, or ask for the file in MP3 / MP4 format.
      </Notice>
    )
  }
  const onError = () => setFailedUrl(item.url)
  const shared = { ref: mediaRef, controls: true, preload: 'metadata', src: item.url, onError, loop: repeat }

  return (
    <div className="media-block">
      {item.category === 'audio' ? (
        <audio className="audio-player" {...shared}>Your browser cannot play this audio.</audio>
      ) : (
        <video className="video-player" playsInline {...shared}>Your browser cannot play this video.</video>
      )}
      <div className="playback-controls">
        <div className="chip-group" role="group" aria-label="Playback speed">
          {SPEEDS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`chip-button ${speed === option.value ? 'chip-selected' : ''}`}
              aria-pressed={speed === option.value}
              onClick={() => setSpeed(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`chip-button ${repeat ? 'chip-selected' : ''}`}
          aria-pressed={repeat}
          onClick={() => setRepeat(!repeat)}
        >
          🔁 Repeat {repeat ? 'on' : 'off'}
        </button>
      </div>
    </div>
  )
}

function Picture({ item }) {
  const [failedUrl, setFailedUrl] = useState(null)
  if (failedUrl === item.url) return <Notice tone="error" title="This picture could not be shown." />
  return (
    <a href={item.url} target="_blank" rel="noreferrer" className="picture-link" title="Tap to open the picture full size">
      <img className="picture" src={item.url} alt={item.title} onError={() => setFailedUrl(item.url)} />
    </a>
  )
}

export default function FileViewer({ item }) {
  if (item.category === 'image') return <Picture item={item} />
  if (item.category === 'audio' || item.category === 'video') return <PlayableMedia item={item} />
  if (textExtensions.has(item.extension)) return <TextDocument item={item} />

  if (item.extension === 'pdf') {
    return (
      <div className="pdf-block">
        <iframe className="pdf-frame" src={item.url} title={item.title} />
        <a className="button button-secondary" href={item.url} target="_blank" rel="noreferrer">
          PDF not showing? Open it full screen
        </a>
      </div>
    )
  }

  return (
    <Notice title={`This ${item.extension.toUpperCase()} file cannot be shown inside the app.`}>
      Save it as PDF or TXT and put it back in the library so it opens here.{' '}
      <a href={item.url} download={item.fileName}>Download the original</a>
    </Notice>
  )
}
