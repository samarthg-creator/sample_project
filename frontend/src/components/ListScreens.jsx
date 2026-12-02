import { categoryInfo, ceremonySteps, libraryItems } from '../libraryCatalog'
import { FileRow } from './HomeScreen'
import { RecordButton, RecordingList } from './Recorder'

const stepNames = Object.fromEntries(ceremonySteps.map((step) => [step.id, `${step.number}. ${step.name}`]))

/* All files of one type (e.g. every audio), grouped by ceremony step. */
export function TypeScreen({ category, onOpenFile }) {
  const info = categoryInfo[category]
  const items = libraryItems.filter((item) => item.category === category)
  const groups = [
    ...ceremonySteps.map((step) => ({
      key: step.id,
      title: `Step ${step.number}: ${step.name}`,
      items: items.filter((item) => item.stepId === step.id),
    })),
    { key: 'other', title: 'Other files', items: items.filter((item) => !item.stepId) },
  ].filter((group) => group.items.length > 0)

  return (
    <div className="list-screen">
      <h2 className="screen-title">
        <span aria-hidden="true">{info.icon}</span> {info.plural}
        <small>{items.length} {items.length === 1 ? 'file' : 'files'}</small>
      </h2>
      {items.length === 0 && <p className="hint">There are no {info.plural.toLowerCase()} yet.</p>}
      {groups.map((group) => (
        <section key={group.key} className="list-group">
          <h3>{group.title}</h3>
          <ul className="file-list">
            {group.items.map((item) => (
              <FileRow key={item.id} item={item} onOpen={onOpenFile} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

/* Every recording the priest has made on this device. */
export function RecordingsScreen() {
  return (
    <div className="list-screen">
      <h2 className="screen-title"><span aria-hidden="true">🎙️</span> My recordings</h2>
      <RecordButton />
      <p className="hint storage-hint">
        Recordings are kept on this phone, in this browser. To keep a permanent copy (or send it on
        WhatsApp), tap <strong>⬇️ Save to phone</strong>.
      </p>
      <RecordingList stepNames={stepNames} emptyText="No recordings yet. Tap “Record a mantra” to make your first one." />
    </div>
  )
}
