import { useCallback, useEffect } from 'react'
import { categoryInfo, findItem, findStep, libraryItems } from './libraryCatalog'
import { useHashRoute, useStoredState, useWakeLock } from './hooks'
import TopBar from './components/TopBar'
import HomeScreen from './components/HomeScreen'
import StepScreen, { ContentBlock, FullscreenButton } from './components/StepScreen'
import { RecordingsScreen, TypeScreen } from './components/ListScreens'
import AutoScroll from './components/AutoScroll'
import './App.css'

function FileScreen({ item, onOpenStep }) {
  const step = item.stepId ? findStep(item.stepId) : null
  return (
    <div className="reader">
      <div className="reader-header">
        <p className="step-progress">{step ? `Part of step ${step.number}: ${step.name}` : 'Single file'}</p>
        <FullscreenButton />
        <h2 className="reader-title">{item.title}</h2>
      </div>
      <div className="reader-body">
        <ContentBlock item={item} showHeading={false} />
      </div>
      {item.category === 'document' && <AutoScroll />}
      {step && (
        <nav className="step-nav step-nav-single">
          <button className="button button-nav button-primary" type="button" onClick={() => onOpenStep(step)}>
            <span className="nav-text">
              <small>Open the whole step</small>
              <span>{step.name}</span>
            </span>
            <span className="nav-arrow" aria-hidden="true">→</span>
          </button>
        </nav>
      )}
    </div>
  )
}

function NotFound({ onHome }) {
  return (
    <section className="empty-state">
      <h2>This page is no longer available</h2>
      <p>The file may have been renamed or removed.</p>
      <button className="button button-primary" type="button" onClick={onHome}>Go to all steps</button>
    </section>
  )
}

export default function App() {
  const [route, navigate] = useHashRoute()
  const [theme, setTheme] = useStoredState('vivah.theme', 'day')
  const [textSize, setTextSize] = useStoredState('vivah.textSize', 'large')
  const [lastStepId, setLastStepId] = useStoredState('vivah.lastStep', null)

  const step = route.screen === 'step' ? findStep(route.id) : null
  const item = route.screen === 'file' ? findItem(route.id) : null
  const isHome = route.screen === 'home'
  const isReading = Boolean(step || item)

  useWakeLock(isReading)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.textSize = textSize
  }, [theme, textSize])

  useEffect(() => {
    if (step) setLastStepId(step.id)
  }, [step, setLastStepId])

  const goHome = useCallback(() => navigate('home'), [navigate])
  const openStep = useCallback((target) => navigate('step', target.id), [navigate])
  const openFile = useCallback((target) => navigate('file', target.id), [navigate])
  const openRecordings = useCallback(() => navigate('recordings'), [navigate])
  // A type with just one file opens that file straight away.
  const openType = useCallback((category) => {
    const matches = libraryItems.filter((candidate) => candidate.category === category)
    if (matches.length === 1) navigate('file', matches[0].id)
    else navigate('type', category)
  }, [navigate])

  let screen
  if (isHome) {
    screen = (
      <HomeScreen
        lastStepId={lastStepId}
        onOpenStep={openStep}
        onOpenFile={openFile}
        onOpenType={openType}
        onOpenRecordings={openRecordings}
      />
    )
  } else if (route.screen === 'type' && categoryInfo[route.id]) screen = <TypeScreen category={route.id} onOpenFile={openFile} />
  else if (route.screen === 'recordings') screen = <RecordingsScreen />
  else if (step) screen = <StepScreen key={step.id} step={step} onOpenStep={openStep} onHome={goHome} />
  else if (item) screen = <FileScreen key={item.id} item={item} onOpenStep={openStep} />
  else screen = <NotFound onHome={goHome} />

  return (
    <div className="app">
      <TopBar
        isHome={isHome}
        onHome={goHome}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'day' ? 'night' : 'day')}
        textSize={textSize}
        onTextSize={setTextSize}
      />
      <main className="page">{screen}</main>
    </div>
  )
}
