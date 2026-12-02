import { useEffect } from 'react'
import { categoryInfo, ceremonySteps } from '../libraryCatalog'
import { useFullscreen } from '../hooks'
import AutoScroll from './AutoScroll'
import FileViewer from './FileViewer'
import { RecordButton, RecordingList } from './Recorder'

export function FullscreenButton() {
  const { supported, isFullscreen, toggle } = useFullscreen()
  if (!supported) return null
  return (
    <button
      className="button button-compact"
      type="button"
      onClick={toggle}
      aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
    >
      <span aria-hidden="true">{isFullscreen ? '🗗' : '⛶'}</span>
      <span className="button-label" aria-hidden="true">{isFullscreen ? 'Exit full screen' : 'Full screen'}</span>
    </button>
  )
}

export function ContentBlock({ item, showHeading, id }) {
  return (
    <article id={id} className={`content-block content-${item.category}`}>
      {showHeading && (
        <h3 className="content-heading">
          <span aria-hidden="true">{item.icon}</span> {item.title}
          <small>{categoryInfo[item.category].label}</small>
        </h3>
      )}
      <FileViewer item={item} />
    </article>
  )
}

/* Icon buttons at the top of a step: tap 🔊 to jump straight to the audio, etc. */
function JumpBar({ items }) {
  const jump = (position) => {
    document.getElementById(`part-${position}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <nav className="jump-bar" aria-label="Jump to a part of this step">
      {items.map((item, position) => (
        <button key={item.id} type="button" className="jump-chip" onClick={() => jump(position)}>
          <span aria-hidden="true">{item.icon}</span>
          <span>{item.title}</span>
        </button>
      ))}
    </nav>
  )
}

export default function StepScreen({ step, onOpenStep, onHome }) {
  const index = ceremonySteps.findIndex((candidate) => candidate.id === step.id)
  const previous = ceremonySteps[index - 1]
  const next = ceremonySteps[index + 1]
  const hasText = step.items.some((item) => item.category === 'document')

  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest('input, textarea, audio, video')) return
      if (event.key === 'ArrowRight' && next) onOpenStep(next)
      if (event.key === 'ArrowLeft' && previous) onOpenStep(previous)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, previous, onOpenStep])

  return (
    <div className="reader">
      <div className="reader-header">
        <p className="step-progress">Step {step.number} of {ceremonySteps.length}</p>
        <FullscreenButton />
        <h2 className="reader-title">{step.name}</h2>
      </div>

      {step.items.length > 1 && <JumpBar items={step.items} />}

      <div className="reader-body">
        {step.items.map((item, position) => (
          <ContentBlock key={item.id} id={`part-${position}`} item={item} showHeading={step.items.length > 1} />
        ))}
      </div>

      <section className="step-recordings" aria-labelledby="step-recordings-title">
        <h3 id="step-recordings-title" className="content-heading">
          <span aria-hidden="true">🎙️</span> My recordings for this step
        </h3>
        <RecordButton stepId={step.id} stepName={step.name} />
        <RecordingList stepId={step.id} />
      </section>

      {hasText && <AutoScroll />}

      {/* On the first step there is nothing to go back to, so Next gets the full width. */}
      <nav className={`step-nav ${previous ? '' : 'step-nav-single'}`} aria-label="Move between steps">
        {previous && (
          <button className="button button-nav" type="button" onClick={() => onOpenStep(previous)}>
            <span className="nav-arrow" aria-hidden="true">←</span>
            <span className="nav-text">
              <small>Previous</small>
              <span>{previous.name}</span>
            </span>
          </button>
        )}
        <button
          className="button button-nav button-primary"
          type="button"
          onClick={() => (next ? onOpenStep(next) : onHome())}
        >
          <span className="nav-text">
            <small>{next ? 'Next' : 'Finished'}</small>
            <span>{next ? next.name : 'All steps'}</span>
          </span>
          <span className="nav-arrow" aria-hidden="true">{next ? '→' : '✓'}</span>
        </button>
      </nav>
    </div>
  )
}
