import { useMemo, useState } from 'react'
import { categoryInfo, ceremonySteps, contentSummary, libraryItems, otherItems, textSnippet } from '../libraryCatalog'
import { useRecordings } from '../recordings'
import SearchBox from './SearchBox'

export function FileRow({ item, onOpen, showStep, snippet }) {
  return (
    <li>
      <button className="file-row" type="button" onClick={() => onOpen(item)}>
        <span className="file-row-icon" aria-hidden="true">{item.icon}</span>
        <span className="file-row-text">
          <strong>{item.title}</strong>
          {snippet && <span className="snippet">“{snippet}”</span>}
          <small>
            {categoryInfo[item.category].label}
            {showStep && item.stepName ? ` · in step “${item.stepName}”` : ''}
          </small>
        </span>
        <span className="chevron" aria-hidden="true">›</span>
      </button>
    </li>
  )
}

/* Big icon buttons: Texts / Audio / Videos / Pictures / My recordings */
function TypeShelf({ onOpenType, onOpenRecordings }) {
  const { items: recordings } = useRecordings()
  const counts = {}
  for (const item of libraryItems) counts[item.category] = (counts[item.category] || 0) + 1

  return (
    <nav className="type-shelf" aria-label="Open files by type">
      {Object.entries(categoryInfo).map(([category, info]) => (
        <button
          key={category}
          type="button"
          className={`type-tile type-${category}`}
          onClick={() => onOpenType(category)}
          disabled={!counts[category]}
        >
          <span className="type-icon" aria-hidden="true">{info.icon}</span>
          <span className="type-label">{info.plural}</span>
          <span className="type-count">{counts[category] || 0}</span>
        </button>
      ))}
      <button type="button" className="type-tile type-recordings" onClick={onOpenRecordings}>
        <span className="type-icon" aria-hidden="true">🎙️</span>
        <span className="type-label">My recordings</span>
        <span className="type-count">{recordings.length}</span>
      </button>
    </nav>
  )
}

function StepCard({ step, onOpen, isLast }) {
  return (
    <li>
      <button className={`step-card ${isLast ? 'step-card-last' : ''}`} type="button" onClick={() => onOpen(step)}>
        <span className="step-number" aria-hidden="true">{step.number}</span>
        <span className="step-card-text">
          <strong><span className="sr-only">Step {step.number}: </span>{step.name}</strong>
          <span className="step-contents">
            {contentSummary(step.items).map(({ category, count, label, plural, icon }) => (
              <span key={category} className="content-chip">
                <span aria-hidden="true">{icon}</span> {count} {count === 1 ? label : plural}
              </span>
            ))}
          </span>
        </span>
        <span className="chevron" aria-hidden="true">›</span>
      </button>
    </li>
  )
}

export default function HomeScreen({ lastStepId, onOpenStep, onOpenFile, onOpenType, onOpenRecordings }) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()

  // Every spoken/typed word must appear (in any order) in the title, step name or mantra text.
  const { results, matchingSteps } = useMemo(() => {
    if (!query) return { results: [], matchingSteps: [] }
    const words = query.split(/\s+/)
    return {
      results: libraryItems.filter((item) => words.every((word) => item.searchText.includes(word))),
      matchingSteps: ceremonySteps.filter((step) => words.every((word) => step.name.toLowerCase().includes(word))),
    }
  }, [query])

  const lastStep = ceremonySteps.find((step) => step.id === lastStepId)
  const nothingFound = query && matchingSteps.length + results.length === 0

  return (
    <div className="home">
      <SearchBox value={search} onChange={setSearch} />

      {query ? (
        <section aria-live="polite">
          <h2 className="section-title">
            {nothingFound ? `Nothing found for “${search.trim()}”` : `Results for “${search.trim()}”`}
          </h2>
          {nothingFound && <p className="hint">Check the spelling, try one word, or switch the voice language.</p>}
          {matchingSteps.length > 0 && (
            <ol className="step-list">
              {matchingSteps.map((step) => (
                <StepCard key={step.id} step={step} onOpen={onOpenStep} />
              ))}
            </ol>
          )}
          {results.length > 0 && (
            <ul className="file-list">
              {results.map((item) => (
                <FileRow key={item.id} item={item} onOpen={onOpenFile} showStep snippet={textSnippet(item, query.split(/\s+/)[0])} />
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
          {lastStep && (
            <button className="continue-card" type="button" onClick={() => onOpenStep(lastStep)}>
              <span className="continue-label">Continue where you left off</span>
              <span className="continue-step">
                Step {lastStep.number}: {lastStep.name} <span aria-hidden="true">→</span>
              </span>
            </button>
          )}

          <TypeShelf onOpenType={onOpenType} onOpenRecordings={onOpenRecordings} />

          {ceremonySteps.length > 0 ? (
            <section>
              <h2 className="section-title">Ceremony steps</h2>
              <ol className="step-list">
                {ceremonySteps.map((step) => (
                  <StepCard key={step.id} step={step} onOpen={onOpenStep} isLast={step.id === lastStepId} />
                ))}
              </ol>
            </section>
          ) : (
            libraryItems.length === 0 && (
              <section className="empty-state">
                <h2>No ceremony files yet</h2>
                <p>Ask the person who maintains this app to add the mantra texts, audio and pictures.</p>
              </section>
            )
          )}

          {otherItems.length > 0 && (
            <details className="other-files" open={ceremonySteps.length === 0}>
              <summary>
                <span>All other files</span>
                <small>{otherItems.length}</small>
              </summary>
              {contentSummary(otherItems).map(({ category, plural, icon }) => (
                <div key={category} className="file-group">
                  <h3><span aria-hidden="true">{icon}</span> {plural}</h3>
                  <ul className="file-list">
                    {otherItems
                      .filter((item) => item.category === category)
                      .map((item) => (
                        <FileRow key={item.id} item={item} onOpen={onOpenFile} />
                      ))}
                  </ul>
                </div>
              ))}
            </details>
          )}
        </>
      )}
    </div>
  )
}
