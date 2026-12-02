import { useEffect, useRef, useState } from 'react'
import { useStoredState } from '../hooks'

const SpeechRecognition = typeof window !== 'undefined'
  && (window.SpeechRecognition || window.webkitSpeechRecognition)

const LANGUAGES = [
  { id: 'en-IN', label: 'English' },
  { id: 'hi-IN', label: 'हिंदी' },
]

const speechErrors = {
  'not-allowed': 'Microphone permission was refused. Tap the 🔒 icon next to the web address and allow Microphone.',
  'service-not-allowed': 'Voice search is blocked in this browser. Please use Google Chrome.',
  'no-speech': 'Didn’t hear anything. Tap 🎤 and speak again.',
  'audio-capture': 'No microphone was found on this device.',
  network: 'Voice search needs internet. Please type instead.',
}

export default function SearchBox({ value, onChange }) {
  const [language, setLanguage] = useStoredState('vivah.voiceLanguage', 'en-IN')
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const recognitionRef = useRef(null)

  useEffect(() => () => recognitionRef.current?.abort(), [])

  const startListening = () => {
    setError('')
    if (!window.isSecureContext) {
      setError('Voice search needs the secure (https) link of the app.')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = language
    recognition.interimResults = true
    recognition.maxAlternatives = 1
    recognition.onresult = (event) => {
      const text = Array.from(event.results).map((result) => result[0].transcript).join(' ')
      // Remove the full stop some phones add at the end.
      onChange(text.replace(/[.।]+$/, '').trim())
    }
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') setError(speechErrors[event.error] || 'Voice search did not work. Please try again or type.')
    }
    recognition.onend = () => setListening(false)
    recognitionRef.current = recognition
    try {
      recognition.start()
      setListening(true)
    } catch {
      setError('Voice search could not start. Please try again.')
    }
  }

  const stopListening = () => recognitionRef.current?.stop()

  return (
    <div className="search-area">
      <div className={`search ${listening ? 'search-listening' : ''}`}>
        <span aria-hidden="true">🔍</span>
        <label className="sr-only" htmlFor="search-input">Search mantras and files</label>
        <input
          id="search-input"
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={listening ? 'Listening… speak now' : 'Search a step or mantra…'}
          enterKeyHint="search"
          autoComplete="off"
        />
        {value && !listening && (
          <button className="search-clear" type="button" onClick={() => onChange('')} aria-label="Clear search">
            ✕
          </button>
        )}
        {SpeechRecognition && (
          <button
            className={`mic-button ${listening ? 'mic-on' : ''}`}
            type="button"
            onClick={listening ? stopListening : startListening}
            aria-label={listening ? 'Stop listening' : 'Search by speaking'}
            aria-pressed={listening}
            title={listening ? 'Stop listening' : 'Speak to search'}
          >
            {listening ? '⏹' : '🎤'}
          </button>
        )}
      </div>

      {SpeechRecognition && (
        <div className="voice-language" role="group" aria-label="Language for voice search">
          <span>Speak in:</span>
          {LANGUAGES.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`chip-button ${language === option.id ? 'chip-selected' : ''}`}
              aria-pressed={language === option.id}
              onClick={() => setLanguage(option.id)}
              disabled={listening}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  )
}
