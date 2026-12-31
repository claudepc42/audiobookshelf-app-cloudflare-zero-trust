const book = (id, title, author = 'Helen Ostrova') => ({ id, title, author, cover: '/book_placeholder.jpg' })

export default {
  label: 'Rate what you finished',
  what: 'Books you finished but never rated. Only there while there are some and the server has NanoHive.',
  fallback: 'nanohive',
  facts: {
    books: [{ id: 'id', title: 'text', author: 'text', cover: 'picture' }],
    starStep: 'number · how fine ratings are: 1, 0.5 or 0.25 stars'
  },
  act: {
    rate: { label: 'Rate', what: 'Saves your stars. Gives back whether it worked, then the book leaves the list', of: 'books', needs: { stars: 'number · from one step up to 5' } },
    open: { label: 'Open', what: 'Opens the book page', of: 'books', to: (book) => `/item/${book.id}` }
  },
  states: {
    some: { books: [book('b1', 'Ward Nine'), book('b2', 'Iron Tide', 'Marcus Vane')], starStep: 0.5 },
    'whole stars': { books: [book('b1', 'Ward Nine')], starStep: 1 }
  }
}
