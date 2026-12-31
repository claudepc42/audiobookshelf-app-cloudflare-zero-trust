const halcyon = {
  id: 'a1',
  kind: 'book',
  title: 'Halcyon',
  author: 'Marcus Vane',
  narrator: 'Owen Tate',
  genre: 'Military',
  description: 'A tired crew, a stolen warship and a war nobody back home knows they are losing. Captain Ada Rook has one rule: everyone goes home.',
  cover: '/book_placeholder.jpg',
  seconds: 71100,
  secondsLeft: 43371,
  percent: 39,
  started: true,
  canListen: true,
  canRead: false,
  downloaded: false,
  canDownload: true,
  arriving: null,
  current: false,
  playing: false,
  starting: false
}
const ebook = { ...halcyon, id: 'a2', title: 'Tales of the Hedge Wizard', author: 'Elowen Marsh', narrator: '', genre: 'Fantasy', seconds: 0, secondsLeft: null, percent: 47, canListen: false, canRead: true }
const bare = { ...halcyon, id: 'a3', title: 'A Title So Long That It Never Fits on One Line, or on Two, and Keeps Going After That', author: '', narrator: '', genre: null, description: null, cover: '', percent: 0 }
const list = (books, more) => ({ books, focus: null, loading: false, ...more })

export default {
  label: 'Books in progress',
  what: 'The books you are in the middle of. The one you touched last comes first.',
  fallback: 'nanohive',
  facts: {
    books: [
      {
        id: 'id',
        kind: 'text · book or podcast',
        title: 'text',
        author: 'text',
        narrator: 'text · several are separated by commas',
        genre: 'text? · only the most exact one',
        description: 'text?',
        cover: 'picture · empty when there is none',
        seconds: 'seconds · how long it is, 0 for an e-book',
        secondsLeft: 'seconds? · nothing for an e-book',
        percent: 'percent · how far you are',
        started: 'yes/no · there is a saved position',
        canListen: 'yes/no · it has sound',
        canRead: 'yes/no · it has an e-book',
        downloaded: 'yes/no · it is on this phone',
        canDownload: 'yes/no · it is not, and you may download it',
        arriving: 'percent? · how much of its download has arrived. Nothing when none is on its way',
        current: 'yes/no · it is in the player',
        playing: 'yes/no · and you hear it right now',
        starting: 'yes/no · it is about to play'
      }
    ],
    focus: 'id? · the book a piece last brought to the front',
    loading: 'yes/no'
  },
  act: {
    open: { label: 'Open', what: 'Opens the book page', of: 'books', to: (book) => `/item/${book.id}` },
    continue: { label: 'Continue', what: 'Goes on playing where you stopped', of: 'books', when: (book) => book.canListen, or: 'pause' },
    pause: { label: 'Pause', what: 'Stops it', of: 'books', when: (book) => book.playing, optional: true },
    read: { label: 'Read', what: 'Opens the book page, the e-book starts from there', of: 'books', when: (book) => book.canRead && !book.canListen },
    download: { label: 'Download', what: 'The same as on its page: asks for the folder and whether to start', of: 'books', when: (book) => book.canDownload && book.arriving === null, optional: true },
    more: { label: 'More', what: 'Opens the menu of its page: history, finished, playlists, files and so on. It is drawn as "Pick one"', of: 'books', optional: true },
    remove: { label: 'Remove from this list', what: 'Takes it off the list, your progress stays', of: 'books' },
    reset: { label: 'Reset progress', what: 'Forgets how far you are. Asks first. It is in the menu of the book as well, which `more` opens', of: 'books', or: 'more' },
    focus: { label: 'Bring to front', what: 'Says which book is in front, and the background shows its cover', of: 'books', optional: true }
  },
  states: {
    'a few': list([halcyon, ebook, bare]),
    one: list([halcyon]),
    none: list([]),
    loading: list([], { loading: true }),
    playing: list([{ ...halcyon, current: true, playing: true }, ebook]),
    'on this phone': list([{ ...halcyon, downloaded: true, canDownload: false }, ebook]),
    'on its way': list([{ ...halcyon, arriving: 46 }, ebook]),
    'a podcast': list([{ ...halcyon, id: 'p1', kind: 'podcast', title: 'The Long Quiet', genre: null, seconds: 0, secondsLeft: null, percent: 20, canListen: false }]),
    'more than ten': list(Array.from({ length: 14 }, (_, i) => ({ ...halcyon, id: `m${i}`, title: `Book ${i + 1}`, percent: i * 7 })))
  }
}
