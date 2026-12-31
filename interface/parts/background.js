export default {
  label: 'Background',
  what: 'Room behind everything, for a theme that wants to show the cover that belongs to the screen.',
  fallback: 'nanohive',
  optional: true,
  facts: {
    cover: 'picture · a book page: its own, a series: its first book’s, everywhere else: the one in front on Home. Can be empty',
    kind: 'text? · item (a book or a series), home (the other main screens) or nothing'
  },
  act: {},
  states: {
    home: { cover: '/book_placeholder.jpg', kind: 'home' },
    book: { cover: '/book_placeholder.jpg', kind: 'item' },
    'nothing yet': { cover: '', kind: 'home' },
    'a screen without one': { cover: '', kind: null }
  }
}
