import { useEffect, useMemo, useRef, useState } from 'react'
import {
  deleteRecording,
  fileExtensionFor,
  formatDuration,
  renameRecording,
  saveRecording,
  useRecordings,
} from '../recordings'

const canRecord = typeof window !== 'undefined'
  && Boolean(navigator.mediaDevices?.getUserMedia)
  && typeof window.MediaRecorder !== 'undefined'

function pickMimeType() {
  const options = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg']
  return options.find((type) => window.MediaRecorder.isTypeSupported?.(type)) || ''
}

function defaultName(stepName) {
  const when = new Date().toLocaleString(undefined, {
    day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
  })
  return stepName ? `${stepName} – ${when}` : `Recording – ${when}`
}

function micErrorMessage(error) {
  if (!window.isSecureContext) {
    return 'Recording needs a secure (https) link. Open the app with the https address, or ask the person who set it up.'
  }
  if (error?.name === 'NotAllowedError') {
    return 'Microphone permission was refused. Tap the 🔒 lock icon next to the web address, allow Microphone, then try again.'
  }
  if (error?.name === 'NotFoundError') return 'No microphone was found on this device.'
  return 'The microphone could not be started. Close other apps using it and try again.'
}

/* The big "Record" button with live timer. */
export function RecordButton({ stepId, stepName }) {
  const [status, setStatus] = useState('idle') // idle | starting | recording | saved | error
  const [message, setMessage] = useState('')
  const [seconds, setSeconds] = useState(0)
  const recorderRef = useRef(null)
  const cancelledRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      // Leaving the screen while recording: stop and keep what was recorded.
      if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    }
  }, [])

  useEffect(() => {
    if (status !== 'recording') return undefined
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [status])

  useEffect(() => {
    if (status !== 'saved') return undefined
    const timer = setTimeout(() => setStatus('idle'), 4000)
    return () => clearTimeout(timer)
  }, [status])

  if (!canRecord) {
    return (
      <p className="hint">
        Recording is not available in this browser. Please use Google Chrome
        {window.isSecureContext ? '' : ' with the https link'}.
      </p>
    )
  }

  const start = async () => {
    setStatus('starting')
    setMessage('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = pickMimeType()
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
      const chunks = []
      const startedAt = Date.now()
      cancelledRef.current = false

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop())
        recorderRef.current = null
        if (cancelledRef.current || chunks.length === 0) {
          if (mountedRef.current) setStatus('idle')
          return
        }
        try {
          await saveRecording({
            blob: new Blob(chunks, { type: recorder.mimeType || mimeType || 'audio/webm' }),
            name: defaultName(stepName),
            stepId,
            duration: (Date.now() - startedAt) / 1000,
          })
          if (mountedRef.current) setStatus('saved')
        } catch {
          if (mountedRef.current) {
            setStatus('error')
            setMessage('The recording could not be saved. The phone may be out of storage space.')
          }
        }
      }

      recorderRef.current = recorder
      recorder.start(1000)
      setSeconds(0)
      setStatus('recording')
    } catch (error) {
      setStatus('error')
      setMessage(micErrorMessage(error))
    }
  }

  const stop = () => recorderRef.current?.stop()
  const cancel = () => {
    cancelledRef.current = true
    recorderRef.current?.stop()
  }

  if (status === 'recording') {
    return (
      <div className="recorder recorder-live" role="status">
        <span className="rec-dot" aria-hidden="true" />
        <span className="rec-time">Recording… {formatDuration(seconds)}</span>
        <button className="button button-primary" type="button" onClick={stop}>
          <span aria-hidden="true">⏹</span> Stop &amp; save
        </button>
        <button className="button" type="button" onClick={cancel}>Cancel</button>
      </div>
    )
  }

  return (
    <div className="recorder">
      <button className="button button-record" type="button" onClick={start} disabled={status === 'starting'}>
        <span aria-hidden="true">🎙️</span>
        {status === 'starting' ? 'Starting microphone…' : stepName ? 'Record for this step' : 'Record a mantra'}
      </button>
      {status === 'saved' && <p className="success" role="status">✓ Recording saved{stepName ? ' to this step' : ''}.</p>}
      {status === 'error' && <p className="error-text" role="alert">{message}</p>}
    </div>
  )
}

function RecordingItem({ recording, showStep, stepName }) {
  const url = useMemo(() => URL.createObjectURL(recording.blob), [recording.blob])
  useEffect(() => () => URL.revokeObjectURL(url), [url])

  const rename = () => {
    const name = window.prompt('New name for this recording:', recording.name)
    if (name && name.trim() && name.trim() !== recording.name) renameRecording(recording, name.trim())
  }
  const remove = () => {
    if (window.confirm(`Delete “${recording.name}”?\n\nThis cannot be undone.`)) deleteRecording(recording.id)
  }

  return (
    <li className="recording">
      <div className="recording-info">
        <strong>{recording.name}</strong>
        <small>
          {formatDuration(recording.duration)}
          {showStep && stepName ? ` · step “${stepName}”` : ''}
        </small>
      </div>
      <audio className="audio-player" controls preload="metadata" src={url} />
      <div className="recording-actions">
        <button className="button button-small" type="button" onClick={rename}>✏️ Rename</button>
        <a
          className="button button-small"
          href={url}
          download={`${recording.name.replace(/[\\/:*?"<>|]+/g, '-')}.${fileExtensionFor(recording.type)}`}
        >
          ⬇️ Save to phone
        </a>
        <button className="button button-small button-danger" type="button" onClick={remove}>🗑️ Delete</button>
      </div>
    </li>
  )
}

/* List of saved recordings — all of them, or just one step's. */
export function RecordingList({ stepId, stepNames = {}, emptyText }) {
  const { status, items } = useRecordings(stepId)
  if (status === 'loading') return null
  if (status === 'error') return <p className="error-text">Saved recordings could not be loaded.</p>
  if (items.length === 0) return emptyText ? <p className="hint">{emptyText}</p> : null
  return (
    <ul className="recording-list">
      {items.map((recording) => (
        <RecordingItem
          key={recording.id}
          recording={recording}
          showStep={stepId === undefined}
          stepName={stepNames[recording.stepId]}
        />
      ))}
    </ul>
  )
}
