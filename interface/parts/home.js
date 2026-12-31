import { authorFacts, author, book, bookFacts, series, seriesFacts } from './cards.js'

const where = { shelf: 'id · of the shelf it is on', itself: 'id · of the book, series or author. The first id is that of the entry, because the same book can be on several shelves' }
const on = (shelf, what) => ({ ...what, id: `${shelf} ${what.id}`, shelf, itself: what.id })
const shelves = {
  shelves: [
    { id: 'recently-added', name: 'Recently Added', kind: 'book', entries: 2 },
    { id: 'recent-series', name: 'Recent Series', kind: 'series', entries: 1 },
    { id: 'newest-authors', name: 'Newest Authors', kind: 'author', entries: 1 }
  ],
  books: [on('recently-added', { ...book, canPlay: true }), on('recently-added', { ...book, id: 'b2', title: 'Goblin Tax', author: 'Barnaby Pike', percent: 0 })],
  series: [on('recent-series', series)],
  authors: [on('newest-authors', author)]
}
const home = { loading: false, refreshing: false, empty: false, signedIn: true }

export default {
  'home-page': {
    label: 'Home',
    what: 'The first screen. A theme can draw it whole and put these parts wherever it wants, or draw only some of them.',
    holds: ['greeting', 'in-progress', 'recent-series', 'rate-finished', 'shelves'],
    facts: {
      loading: 'yes/no · there is nothing to show yet',
      refreshing: 'yes/no · what is there may be from last time, newer things are on the way',
      empty: 'yes/no · there is nothing in this library, or no connection and nothing downloaded',
      signedIn: 'yes/no'
    },
    act: { connect: { label: 'Connect to a server', what: 'Opens the screen for signing in', when: (facts) => !facts.signedIn } },
    states: { full: home, refreshing: { ...home, refreshing: true }, loading: { ...home, loading: true }, empty: { ...home, empty: true }, 'signed out': { ...home, empty: true, signedIn: false } }
  },
  shelves: {
    label: 'Shelves of Home',
    what: 'The shelves of the server in your order, without those you have hidden.',
    facts: {
      shelves: [{ id: 'id', name: 'text · in the language of the app', kind: 'text · what is on it: book (also podcasts), episode, series or author', entries: 'number' }],
      books: [{ ...bookFacts, ...where }],
      series: [{ ...seriesFacts, ...where }],
      authors: [{ ...authorFacts, ...where }]
    },
    act: {
      open: { label: 'Open', what: 'Opens the page of this book, podcast or episode', of: 'books' },
      play: { label: 'Play or pause', what: 'Plays it, or stops it when you are hearing it', of: 'books', when: (entry) => entry.canPlay },
      openSeries: { label: 'Open', what: 'Opens the series', of: 'series' },
      openAuthor: { label: 'Open', what: 'Shows the books of this author', of: 'authors' }
    },
    states: { some: shelves, none: { shelves: [], books: [], series: [], authors: [] } }
  }
}
