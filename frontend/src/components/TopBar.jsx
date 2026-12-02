const APP_NAME = 'Vivah Ceremony Guide'

const TEXT_SIZES = [
  { id: 'medium', label: 'Medium' },
  { id: 'large', label: 'Large' },
  { id: 'xlarge', label: 'Extra large' },
  { id: 'huge', label: 'Huge' },
]

export default function TopBar({ isHome, onHome, theme, onToggleTheme, textSize, onTextSize }) {
  const sizeIndex = Math.max(0, TEXT_SIZES.findIndex((size) => size.id === textSize))
  const changeSize = (delta) => {
    const next = TEXT_SIZES[Math.min(TEXT_SIZES.length - 1, Math.max(0, sizeIndex + delta))]
    onTextSize(next.id)
  }

  return (
    <header className="topbar">
      {isHome ? (
        <h1 className="app-name" aria-label={APP_NAME}>
          <span aria-hidden="true">🪔 Vivah<span className="hide-on-tiny"> Ceremony</span> Guide</span>
        </h1>
      ) : (
        <button className="button button-home" type="button" onClick={onHome}>
          <span aria-hidden="true">🏠</span> Home
        </button>
      )}

      <div className="topbar-tools">
        <div className="size-control" role="group" aria-label={`Text size: ${TEXT_SIZES[sizeIndex].label}`}>
          <button
            className="tool-button"
            type="button"
            onClick={() => changeSize(-1)}
            disabled={sizeIndex === 0}
            aria-label="Make text smaller"
            title="Smaller text"
          >
            A−
          </button>
          <button
            className="tool-button tool-button-large"
            type="button"
            onClick={() => changeSize(1)}
            disabled={sizeIndex === TEXT_SIZES.length - 1}
            aria-label="Make text bigger"
            title="Bigger text"
          >
            A+
          </button>
        </div>
        <button
          className="tool-button"
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'day' ? 'Switch to night mode' : 'Switch to day mode'}
          title={theme === 'day' ? 'Night mode (dark screen)' : 'Day mode (bright screen)'}
        >
          {theme === 'day' ? '🌙' : '☀️'}
        </button>
      </div>
    </header>
  )
}
