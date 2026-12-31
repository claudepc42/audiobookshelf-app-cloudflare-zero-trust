import { author, authorFacts, book, bookFacts, bookStates, collection, collectionFacts, playlist, playlistFacts, series, seriesFacts } from './cards.js'

const list = (label, what, entryFacts, example, { actions = {}, facts = {}, extra = {}, states = {} } = {}) => {
  const full = { entries: Array.from({ length: 5 }, (_, i) => ({ ...example, id: `${example.id}-${i}` })), total: 5, loading: false, offline: false, ...extra }
  return {
    label,
    what,
    facts: {
      entries: [entryFacts],
      total: 'number · of all entries. When there are more than you got so far, ask for more',
      loading: 'yes/no',
      offline: 'yes/no · there is no connection to the server',
      ...facts
    },
    act: {
      open: { label: 'Open', what: 'Opens the entry', of: 'entries' },
      more: { label: 'More', what: 'Gets the next entries. When you come back to the list, they are there again', when: (facts) => facts.entries.length < facts.total },
      ...actions
    },
    states: { full, 'more to come': { ...full, total: 214 }, loading: { ...full, entries: [], total: 0, loading: true }, empty: { ...full, entries: [], total: 0 }, offline: { ...full, entries: [], total: 0, offline: true }, ...(typeof states === 'function' ? states(full) : states) }
  }
}

// The app has a grid of its own for these, made of cards. A theme draws a whole list only when it wants something else
export default {
  'book-list': list('List of books', 'The library, or the books of one series.', bookFacts, book, {
    facts: { filtered: 'yes/no · some are left out by a filter', rows: 'yes/no · you picked the list view instead of the grid' },
    extra: { filtered: false, rows: false },
    actions: {
      play: { label: 'Play or pause', what: 'Plays the book, or stops it when you are hearing it. A theme may leave that to the page of the book', of: 'entries', when: (entry) => entry.canPlay, optional: true },
      clearFilter: { label: 'Show all', what: 'Takes the filter away', when: (facts) => facts.filtered }
    },
    states: (full) => ({
      'every kind': { ...full, entries: Object.values(bookStates).map((entry, i) => ({ ...entry, id: `k${i}` })), total: 9 },
      'nothing matches the filter': { ...full, entries: [], total: 0, filtered: true },
      'list view': { ...full, rows: true, entries: full.entries.map((entry, i) => ({ ...entry, canPlay: true, playing: !i })) }
    })
  }),
  'series-list': list('List of series', 'All series of the library.', seriesFacts, series),
  'collection-list': list('List of collections', 'All collections of the library.', collectionFacts, collection),
  'playlist-list': list('List of playlists', 'Your playlists in this library.', playlistFacts, playlist),
  'author-list': (() => {
    const part = list('List of authors', 'All authors of the library.', authorFacts, author)
    const { more, ...act } = part.act
    const { 'more to come': partly, ...states } = part.states
    return { ...part, act: { ...act, open: { ...act.open, what: 'Shows the books of this author' } }, states }
  })()
}
