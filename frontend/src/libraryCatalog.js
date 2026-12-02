/*
 * Finds every file inside src/library and organises it for the app.
 *
 * Ceremony steps
 *   Put files in numbered folders inside  src/library/ceremony/
 *     ceremony/01-ganesh-puja/mantra.txt
 *     ceremony/01-ganesh-puja/recitation.mp3
 *     ceremony/02-kanyadaan/...
 *   The number sets the order, the rest of the folder name becomes the step name.
 *
 * Other files
 *   Files in documents/, images/, audio/ or video/ appear under "All files".
 */
const files = import.meta.glob(
  './library/**/*.{pdf,txt,md,markdown,rtf,doc,docx,odt,png,jpg,jpeg,gif,webp,avif,bmp,svg,mp3,wav,ogg,oga,m4a,aac,flac,opus,mp4,webm,mov,m4v,ogv}',
  { eager: true, import: 'default', query: '?url' },
)

// The words inside text files, so search can find a mantra by its content.
const textContents = import.meta.glob('./library/**/*.{txt,md,markdown}', {
  eager: true,
  import: 'default',
  query: '?raw',
})

const categoryByExtension = {
  pdf: 'document', txt: 'document', md: 'document', markdown: 'document',
  rtf: 'document', doc: 'document', docx: 'document', odt: 'document',
  png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image',
  avif: 'image', bmp: 'image', svg: 'image',
  mp3: 'audio', wav: 'audio', ogg: 'audio', oga: 'audio', m4a: 'audio',
  aac: 'audio', flac: 'audio', opus: 'audio',
  mp4: 'video', webm: 'video', mov: 'video', m4v: 'video', ogv: 'video',
}

export const categoryInfo = {
  document: { label: 'Text', plural: 'Texts', icon: '📜' },
  image: { label: 'Picture', plural: 'Pictures', icon: '🖼️' },
  audio: { label: 'Audio', plural: 'Audio', icon: '🔊' },
  video: { label: 'Video', plural: 'Videos', icon: '🎬' },
}

// Within a step: text first (what the priest reads), then pictures, audio, video.
const categoryRank = { document: 0, image: 1, audio: 2, video: 3 }

const ORDER_PREFIX = /^(\d+)[\s._-]+/

function readableName(raw) {
  const cleaned = raw.replace(ORDER_PREFIX, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim()
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
}

function orderNumber(raw) {
  const match = raw.match(ORDER_PREFIX)
  return match ? Number(match[1]) : null
}

const allItems = Object.entries(files).map(([path, url]) => {
  const parts = path.replace('./library/', '').split('/')
  const fileName = parts[parts.length - 1]
  const extension = fileName.split('.').pop().toLowerCase()
  const category = categoryByExtension[extension]
  const baseName = fileName.replace(/\.[^.]+$/, '')
  const stepId = parts[0] === 'ceremony' && parts.length >= 3 ? parts[1] : null
  return {
    id: path,
    fileName,
    extension,
    category,
    url,
    stepId,
    order: orderNumber(baseName),
    icon: categoryInfo[category].icon,
    title: readableName(baseName),
    searchText: [readableName(baseName), fileName, textContents[path] || ''].join(' ').toLowerCase(),
  }
})

/* Finds where the search words appear inside a mantra, to show a short preview line. */
export function textSnippet(item, query) {
  const content = textContents[item.id]
  if (!content || !query) return null
  const at = content.toLowerCase().indexOf(query)
  if (at === -1) return null
  const lineStart = content.lastIndexOf('\n', at) + 1
  const lineEnd = content.indexOf('\n', at)
  const line = content.slice(lineStart, lineEnd === -1 ? undefined : lineEnd).trim()
  return line.length > 90 ? `${line.slice(0, 90)}…` : line
}

function compareItems(left, right) {
  const leftOrder = left.order ?? Infinity
  const rightOrder = right.order ?? Infinity
  if (leftOrder !== rightOrder) return leftOrder - rightOrder
  if (left.category !== right.category) return categoryRank[left.category] - categoryRank[right.category]
  return left.fileName.localeCompare(right.fileName, undefined, { numeric: true })
}

const stepMap = new Map()
for (const item of allItems) {
  if (!item.stepId) continue
  if (!stepMap.has(item.stepId)) {
    stepMap.set(item.stepId, {
      id: item.stepId,
      name: readableName(item.stepId),
      order: orderNumber(item.stepId),
      items: [],
    })
  }
  stepMap.get(item.stepId).items.push(item)
}

export const ceremonySteps = [...stepMap.values()]
  .sort((left, right) => (left.order ?? Infinity) - (right.order ?? Infinity) || left.id.localeCompare(right.id, undefined, { numeric: true }))
  .map((step, index) => ({ ...step, number: index + 1, items: step.items.sort(compareItems) }))

const stepNameById = Object.fromEntries(ceremonySteps.map((step) => [step.id, step.name]))

export const libraryItems = allItems
  .map((item) => {
    const stepName = item.stepId ? stepNameById[item.stepId] : null
    return { ...item, stepName, searchText: `${item.searchText} ${(stepName || '').toLowerCase()}` }
  })
  .sort((left, right) => left.title.localeCompare(right.title, undefined, { numeric: true }))

export const otherItems = libraryItems.filter((item) => !item.stepId)

export function findItem(id) {
  return libraryItems.find((item) => item.id === id)
}

export function findStep(id) {
  return ceremonySteps.find((step) => step.id === id)
}

/* "2 Texts, 1 Audio" style summary of a list of files. */
export function contentSummary(items) {
  const counts = {}
  for (const item of items) counts[item.category] = (counts[item.category] || 0) + 1
  return Object.keys(categoryInfo)
    .filter((category) => counts[category])
    .map((category) => ({ category, count: counts[category], ...categoryInfo[category] }))
}
