const cover = '/book_placeholder.jpg'
const rating = { average: 'number · 0 to 5', count: 'number · of ratings, for a series: of rated books' }
const open = { label: 'Open', what: 'Opens it' }
const play = { label: 'Play or pause', what: 'Plays it, or stops it when you are hearing it' }

// The same facts everywhere: on a card, in a row and in a list of a theme's own
export const bookFacts = {
  id: 'id',
  kind: 'text · book, podcast, episode, or series (when a whole series is folded into one entry)',
  title: 'text',
  author: 'text',
  podcast: 'text · where an episode is from',
  cover: 'picture · empty when there is none',
  explicit: 'yes/no',
  seconds: 'seconds · how long it is',
  percent: 'percent · how far you are',
  finished: 'yes/no',
  books: 'number · of books, for a series',
  numbers: 'text · which books of the series, when only some of them are meant',
  // For a whole series. The book you are in is the one you were in last and haven't finished, or else the first that isn't finished
  folded: { author: 'text · of its first book', covers: 'pictures · the book you are in, then those after it, up to three', percent: 'percent · how far you are in that book', finished: 'yes/no · all of them' },
  episode: 'text · number of the episode, if it has one',
  episodes: 'number · of a podcast',
  episodesLeft: 'number · you have not finished yet',
  broken: 'yes/no · its files are missing or damaged',
  feed: 'yes/no · it has an open RSS feed',
  rating,
  sortedBy: 'text? · what the list is sorted by, if a card should show it: added, modified, created, length, size or episodes',
  added: 'time?',
  modified: 'time? · its files',
  created: 'time? · its files',
  size: 'number · in bytes',
  number: 'text · its number in the series, where that matters',
  downloaded: 'yes/no',
  canPlay: 'yes/no · it can be played from here',
  playing: 'yes/no · you hear it right now',
  starting: 'yes/no · it is about to play'
}
export const seriesFacts = {
  id: 'id',
  name: 'text',
  books: 'number',
  finished: 'number · of books',
  percent: 'percent · started books count too',
  cover: 'picture · its own, from the server’s admin. Usually empty',
  covers: 'pictures · of its first books, up to ten',
  rating
}
export const collectionFacts = {
  id: 'id',
  name: 'text',
  books: 'number',
  covers: 'pictures · of its first books, up to ten',
  icon: 'text · name of a Material symbol that fits',
  color: 'text · as #rrggbb'
}
export const playlistFacts = { id: 'id', name: 'text', entries: 'number', covers: 'pictures · of its first entries, up to ten' }
export const authorFacts = { id: 'id', name: 'text', books: 'number', photo: 'picture · empty when there is none' }

export const book = {
  id: 'b1',
  kind: 'book',
  title: 'Halcyon',
  author: 'Marcus Vane',
  podcast: '',
  cover,
  explicit: false,
  seconds: 71100,
  percent: 39,
  finished: false,
  books: 0,
  numbers: '',
  folded: null,
  episode: '',
  episodes: 0,
  episodesLeft: 0,
  broken: false,
  feed: false,
  rating: { average: 4.5, count: 3 },
  sortedBy: null,
  added: 1766500000000,
  modified: 1766400000000,
  created: 1766300000000,
  size: 412000000,
  number: '9',
  downloaded: false,
  canPlay: false,
  playing: false,
  starting: false
}
const plain = { ...book, percent: 0, number: '', rating: null }
export const bookStates = {
  'in progress': book,
  'not started': plain,
  finished: { ...book, percent: 100, finished: true },
  'no cover, long title': { ...plain, cover: '', title: 'A Title So Long That It Never Fits on One Line, or on Two' },
  'on this phone': { ...plain, downloaded: true },
  'files missing': { ...plain, broken: true },
  'sorted by size': { ...plain, sortedBy: 'size' },
  'a whole series': { ...plain, kind: 'series', title: 'Goblin Tax', author: '', books: 3, numbers: '1-3', folded: { author: 'Barnaby Pike', covers: [cover, cover, cover], percent: 30, finished: false } },
  podcast: { ...plain, kind: 'podcast', title: 'The Long Quiet', author: 'Nora Finch', seconds: 0, episodes: 24, episodesLeft: 7 }
}
export const series = { id: 's1', name: 'Meridian Fleet', books: 21, finished: 9, percent: 47, cover: '', covers: [cover, cover, cover], rating: { average: 4.2, count: 12 } }
export const collection = { id: 'c1', name: 'Space Opera Nights', books: 4, covers: [cover, cover], icon: 'rocket_launch', color: '#3b5bd9' }
export const playlist = { id: 'l1', name: 'For the road', entries: 6, covers: [cover, cover, cover] }
export const author = { id: 'w1', name: 'Marcus Vane', books: 12, photo: '' }

const size = { width: 'number · in points', height: 'number', showText: 'yes/no · there is room under it for two short lines. If not, the cover has to say it all' }
const sized = (states, width, height = 160) => Object.fromEntries(Object.entries(states).map(([name, facts]) => [name, { ...facts, width, height, showText: true }]))
const when = (facts) => facts.canPlay

// tile: it sits in a grid the app lays out. The piece fills a box of facts.width by facts.height, text goes below it
export default {
  'book-card': {
    label: 'Book',
    what: 'A book, a podcast, an episode or a whole series, in a shelf or a grid.',
    tile: true,
    facts: { ...bookFacts, ...size },
    act: { open, play: { ...play, when } },
    states: {
      ...sized({ ...bookStates, episode: { ...plain, kind: 'episode', title: 'Pilot', podcast: 'The Long Quiet', episode: '1', canPlay: true, playing: true } }, 160),
      'covers only': { ...book, width: 100, height: 160, showText: false }
    }
  },
  'book-row': {
    label: 'Book in a list',
    what: 'The same in the list view, as wide as the screen.',
    tile: true,
    facts: { ...bookFacts, ...size },
    act: { open, play: { ...play, when } },
    states: sized({ ...bookStates, playing: { ...book, canPlay: true, playing: true }, starting: { ...book, canPlay: true, starting: true } }, 344, 88)
  },
  'series-card': {
    label: 'Series',
    what: 'A series, in a shelf or a grid.',
    tile: true,
    facts: { ...seriesFacts, ...size },
    act: { open },
    states: sized({ 'in progress': series, 'not started': { ...series, finished: 0, percent: 0, rating: null }, finished: { ...series, finished: 21, percent: 100 }, 'one book': { ...series, books: 1, finished: 0, percent: 0, covers: [cover], rating: null }, 'its own cover': { ...series, cover } }, 320)
  },
  'collection-card': {
    label: 'Collection',
    what: 'A collection, in the grid.',
    tile: true,
    facts: { ...collectionFacts, ...size },
    act: { open },
    states: sized({ full: collection, empty: { id: 'c2', name: 'Someday', books: 0, covers: [], icon: 'library_books', color: '#5c5048' } }, 320)
  },
  'playlist-card': {
    label: 'Playlist',
    what: 'A playlist, in the grid.',
    tile: true,
    facts: { ...playlistFacts, ...size },
    act: { open },
    states: sized({ full: playlist, empty: { ...playlist, entries: 0, covers: [] } }, 160)
  },
  'author-card': {
    label: 'Author',
    what: 'An author, in a shelf or a grid.',
    tile: true,
    facts: { ...authorFacts, ...size },
    act: { open: { label: 'Open', what: 'Shows the books of this author' } },
    states: sized({ 'no photo': author, 'with a photo': { ...author, photo: cover } }, 160, 200)
  }
}
