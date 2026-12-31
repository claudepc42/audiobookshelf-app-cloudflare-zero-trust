const cover = '/book_placeholder.jpg'
const hit = { id: 'book-0', kind: 'book', title: 'Dead Air', subtitle: '', author: 'Nora Finch', covers: [cover], rating: null, library: '' }
const none = { text: '', searched: '', busy: false, hits: [], copies: [] }
const some = {
  ...none,
  text: 'dead',
  searched: 'dead',
  hits: [
    { ...hit, rating: { average: 4.5, count: 3 } },
    { ...hit, id: 'series-0', kind: 'series', author: '', covers: [cover, cover] },
    { ...hit, id: 'author-0', kind: 'author', title: 'Dead Poets', author: '', covers: [''] },
    { ...hit, id: 'narrator-0', kind: 'narrator', title: 'Deadeye Dick', author: '', covers: [] },
    { ...hit, id: 'tag-0', kind: 'tag', title: 'deadpan', author: '', covers: [] },
    { ...hit, id: 'episode-0', kind: 'episode', title: 'Dead Ends', subtitle: 'The Long Quiet' }
  ]
}

export default {
  search: {
    label: 'Search',
    what: 'Finds books, podcasts, episodes, series, authors, narrators and tags. In all libraries at once, unless you have switched that off.',
    facts: {
      text: 'text · what you typed',
      searched: 'text · what the hits are for. Follows the text after half a second',
      busy: 'yes/no',
      hits: [
        {
          id: 'id',
          kind: 'text · book, podcast, episode, series, author, narrator or tag. Hits of a kind come together, in this order',
          title: 'text · or the name',
          subtitle: 'text · for an episode, its podcast',
          author: 'text',
          covers: 'pictures · one cover, all of a series, or the photo of an author',
          rating: { average: 'number · 0 to 5', count: 'number' },
          library: 'text · the library it is in, when several were searched'
        }
      ],
      copies: [{ id: 'id', of: 'id · the hit it belongs to', library: 'text' }]
    },
    act: {
      type: { label: 'Search', what: 'Changes the text. Empty clears everything', needs: { text: 'text' } },
      open: { label: 'Open', what: 'Opens it. For an author, narrator or tag: the library with only those books. Changes the library when it is in another one', of: 'hits' },
      openCopy: { label: 'Open', what: 'Opens the same one in another library', of: 'copies' }
    },
    states: {
      'nothing yet': none,
      busy: { ...none, text: 'dead', searched: 'dead', busy: true },
      'one of each': some,
      'in two libraries': { ...some, hits: [{ ...hit, library: 'Audiobooks' }], copies: [{ id: 'c1', of: 'book-0', library: 'Audiobooks' }, { id: 'c2', of: 'book-0', library: 'Kids' }] },
      'nothing found': { ...none, text: 'xyz', searched: 'xyz' }
    }
  },
  'search-copies': {
    label: 'Where a hit is from',
    what: 'On a hit in the official search screen: the library it was found in, or all of them.',
    fallback: 'nanohive',
    facts: { library: 'text', copies: [{ id: 'id', library: 'text', path: 'text · where it leads, for a link. Empty for a series or an author' }] },
    act: { open: { label: 'Open', what: 'Opens this copy', of: 'copies' } },
    states: { one: { library: 'Kids', copies: [] }, two: { library: 'Audiobooks', copies: [{ id: 'a', library: 'Audiobooks', path: '/item/a' }, { id: 'b', library: 'Kids', path: '/item/b' }] } }
  }
}
