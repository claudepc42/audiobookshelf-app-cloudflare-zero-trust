import { count, span } from '../words'

// What a book says about itself, wherever it stands
export const doneText = (book) => (book.finished ? 'CLEAR!' : '')

export function bookNotes(book) {
  if (book.kind === 'series') return [count(book.books, 'book'), book.numbers].filter(Boolean)
  if (book.kind === 'podcast') return [count(book.episodes, 'episode'), book.episodesLeft && `${book.episodesLeft} to go`].filter(Boolean)
  if (book.kind === 'episode') return [book.podcast, book.seconds && span(book.seconds)].filter(Boolean)
  return [book.seconds && span(book.seconds)].filter(Boolean)
}

// The line below its title
export const bookFrom = (book) => (book.kind === 'episode' ? book.podcast : book.author || book.folded?.author || '')

export const bookItem = (book) => ({
  id: book.id,
  covers: book.cover ? [book.cover] : [],
  title: book.title,
  sub: bookFrom(book),
  badge: book.broken ? 'BROKEN' : book.kind === 'series' ? `x${book.books}` : book.kind === 'podcast' && book.episodesLeft ? `x${book.episodesLeft}` : doneText(book) || (book.number ? `#${book.number}` : ''),
  pct: book.percent,
  done: book.finished,
  canPlay: book.canPlay,
  playing: book.playing
})
