const cover = '/book_placeholder.jpg'
const some = [
  { id: 'n1', name: 'Owen Tate', books: 14, covers: [cover, cover, cover], path: '/bookshelf/library' },
  { id: 'n2', name: 'Imogen Hale', books: 3, covers: [cover], path: '/bookshelf/library' },
  { id: 'n3', name: 'Someone without covers', books: 1, covers: [], path: '/bookshelf/library' }
]
const list = { narrators: some, total: 3, query: '', order: 'books', loading: false }

export default {
  label: 'Narrators',
  what: 'Everyone who reads a book of this library.',
  fallback: 'nanohive',
  facts: {
    narrators: [{ id: 'id', name: 'text', books: 'number', covers: 'pictures · of up to three of the books', path: 'text · where it leads, for a link' }],
    total: 'number · of all narrators, also those the search leaves out',
    query: 'text · what you typed',
    order: 'text · books (most books first) or name',
    loading: 'yes/no'
  },
  act: {
    open: { label: 'Open', what: 'Shows the books this person reads', of: 'narrators' },
    search: { label: 'Search', what: 'Only shows names with this in them', needs: { text: 'text' } },
    sort: { label: 'Sort', what: 'Changes the order', needs: { order: 'one of books or name' } }
  },
  states: {
    some: list,
    searched: { ...list, narrators: some.slice(0, 1), query: 'tate' },
    'none found': { ...list, narrators: [], query: 'xyz' },
    'none at all': { ...list, narrators: [], total: 0 },
    loading: { ...list, narrators: [], total: 0, loading: true }
  }
}
