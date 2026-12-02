import { useEffect, useRef, useState } from 'react'
import { useStoredState } from '../hooks'

const SPEEDS = [
  { id: 1, label: 'Slow', pixelsPerSecond: 14 },
  { id: 2, label: 'Medium', pixelsPerSecond: 28 },
  { id: 3, label: 'Fast', pixelsPerSecond: 48 },
]

/*
 * Hands-free reading: the page scrolls slowly by itself, so the priest can
 * keep reciting while his hands are busy. Touching the screen pauses it.
 */
export default function AutoScroll() {
  const [running, setRunning] = useState(false)
  const [speedId, setSpeedId] = useStoredState('vivah.scrollSpeed', 1)
  const speed = SPEEDS.find((option) => option.id === speedId) || SPEEDS[0]
  const carry = useRef(0)

  useEffect(() => {
    if (!running) return undefined
    let frame
    let last = performance.now()
    const tick = (now) => {
      // Scroll by fractions of a pixel smoothly, whatever the screen's frame rate.
      carry.current += ((now - last) / 1000) * speed.pixelsPerSecond
      last = now
      const whole = Math.floor(carry.current)
      if (whole >= 1) {
        window.scrollBy(0, whole)
        carry.current -= whole
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      if (atBottom) {
        setRunning(false)
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    const pause = () => setRunning(false)
    window.addEventListener('touchstart', pause, { passive: true })
    window.addEventListener('wheel', pause, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('touchstart', pause)
      window.removeEventListener('wheel', pause)
    }
  }, [running, speed.pixelsPerSecond])

  const changeSpeed = (delta) => {
    const next = SPEEDS[Math.min(SPEEDS.length - 1, Math.max(0, SPEEDS.indexOf(speed) + delta))]
    setSpeedId(next.id)
  }

  return (
    <div
      className={`auto-scroll ${running ? 'auto-scroll-on' : ''}`}
      role="group"
      aria-label="Auto-scroll"
      // Tapping these buttons must not count as "touch the screen to pause".
      onTouchStart={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      {running && (
        <button
          className="scroll-speed"
          type="button"
          onClick={() => changeSpeed(-1)}
          disabled={speed === SPEEDS[0]}
          aria-label="Scroll slower"
        >
          −
        </button>
      )}
      <button
        className="scroll-toggle"
        type="button"
        onClick={() => setRunning(!running)}
        aria-pressed={running}
      >
        <span aria-hidden="true">{running ? '⏸' : '⏬'}</span>
        {running ? ` ${speed.label}` : ' Auto-scroll'}
      </button>
      {running && (
        <button
          className="scroll-speed"
          type="button"
          onClick={() => changeSpeed(1)}
          disabled={speed === SPEEDS[SPEEDS.length - 1]}
          aria-label="Scroll faster"
        >
          +
        </button>
      )}
    </div>
  )
}
