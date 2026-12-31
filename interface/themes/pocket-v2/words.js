// How Pocket says times, sizes and days

const two = (n) => String(n).padStart(2, '0')

// 12:31 or 3:32:13
export function clock(seconds) {
  const s = Math.max(0, Math.round(seconds || 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`
}

// 3h 8m
export function span(seconds) {
  const minutes = Math.round((seconds || 0) / 60)
  const h = Math.floor(minutes / 60)
  if (!h) return `${minutes}m`
  return minutes % 60 && h < 100 ? `${h}h ${minutes % 60}m` : `${h}h`
}

export const day = (time) => (time ? new Date(time).toLocaleDateString() : '')
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function size(bytes) {
  if (!bytes) return ''
  const step = Math.min(3, Math.floor(Math.log(bytes) / Math.log(1000)))
  const n = bytes / 1000 ** step
  return `${n < 10 && step ? n.toFixed(1) : Math.round(n)} ${['B', 'KB', 'MB', 'GB'][step]}`
}

// What a card says when a list is sorted by something you can't see on it. narrow: there is only room for the date itself
export function sortedText(book, narrow) {
  switch (book.sortedBy) {
    case 'added':
      return `${narrow ? '' : 'Added '}${day(book.added)}`
    case 'modified':
      return `${narrow ? '' : 'Changed '}${day(book.modified)}`
    case 'created':
      return `${narrow ? '' : 'Made '}${day(book.created)}`
    case 'length':
      return span(book.seconds)
    case 'size':
      return size(book.size)
    case 'episodes':
      return count(book.episodes, 'episode')
    default:
      return ''
  }
}

// 22:00, the way your phone says it
export function timeText(time) {
  const [hour, minute] = String(time || '0:0').split(':').map(Number)
  return new Date(2026, 0, 1, hour || 0, minute || 0).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
}
// https://books.example.org/ is just books.example.org
export const hostOf = (address) => String(address || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '')
