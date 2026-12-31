const cover = '/book_placeholder.jpg'
const link = (id, name) => ({ id, name, path: '/bookshelf/library' })
const links = (what) => [{ id: 'id', name: `text · ${what}`, path: 'text · where it leads, for a link' }]
const show = (what, of) => ({ label: what, what: `Shows the library with only this ${what.toLowerCase()}`, of })

const actions = { kind: 'book', canPlay: true, playing: false, starting: false, canRead: false, format: '', onPhone: false, canDownload: true, downloading: false, downloaded: null, missing: false }
const about = {
  narrators: [link('Owen Tate', 'Owen Tate'), link('Imogen Hale', 'Imogen Hale')],
  genres: [link('Military', 'Military')],
  authors: [link('w1', 'Marcus Vane')],
  podcastAuthor: '',
  series: [{ id: 's1', name: 'Meridian Fleet', number: '9', path: '/bookshelf/series/s1' }],
  tags: [],
  year: '2021',
  seconds: 71100,
  publisher: 'Longship Audio',
  size: 412000000,
  language: 'English',
  podcastType: ''
}
const chapters = Array.from({ length: 6 }, (_, i) => ({ id: i, title: `Chapter ${i + 1}`, start: i * 3600, seconds: 3600 }))
const text = 'A tired crew, a stolen warship and a war nobody back home knows they are losing.'

/* The page of one book or one podcast. A theme can draw the whole page and put these parts wherever it wants, or draw only some
   of them and leave the page as it is. */
export default {
  'book-page': {
    label: 'Page of a book',
    what: 'Everything about one book or one podcast.',
    holds: ['book-cover', 'book-title', 'book-warning', 'book-actions', 'lookup', 'book-progress', 'ratings', 'book-facts', 'dates', 'report', 'book-text', 'book-episodes', 'book-chapters', 'book-tracks', 'book-ebooks'],
    facts: { loading: 'yes/no · none of the parts in here show anything yet', kind: 'text · book or podcast' },
    act: {},
    states: { book: { loading: false, kind: 'book' }, podcast: { loading: false, kind: 'podcast' }, loading: { loading: true, kind: 'book' } }
  },
  'book-cover': {
    label: 'Cover',
    what: 'The cover of the book this page is about.',
    holds: ['finished-mark'],
    facts: { cover: 'picture · empty when there is none', title: 'text', percent: 'percent', finished: 'yes/no' },
    act: { enlarge: { label: 'Enlarge', what: 'Shows the cover on the whole screen' } },
    states: { 'in progress': { cover, title: 'Halcyon', percent: 39, finished: false }, finished: { cover, title: 'Halcyon', percent: 100, finished: true }, 'no cover': { cover: '', title: 'Halcyon', percent: 0, finished: false } }
  },
  'book-title': {
    label: 'Title',
    what: 'What it is called.',
    facts: { title: 'text', subtitle: 'text · can be empty', explicit: 'yes/no', abridged: 'yes/no' },
    act: {},
    states: { short: { title: 'Halcyon', subtitle: '', explicit: false, abridged: false }, everything: { title: 'A Title So Long That It Never Fits on One Line', subtitle: 'And a subtitle', explicit: true, abridged: true } }
  },
  'book-warning': {
    label: 'Downloaded from somewhere else',
    what: 'The copy on this phone belongs to another server or another user, so your progress in it goes there.',
    facts: { other: 'text · what is another one: server, user or connection', from: 'text · address of the server it is from' },
    act: {},
    states: { 'another server': { other: 'server', from: 'https://books.example.org' }, 'another user': { other: 'user', from: 'https://books.example.org' }, 'another connection': { other: 'connection', from: 'https://books.example.org' } }
  },
  'book-actions': {
    label: 'What you can do with it',
    what: 'Playing, reading and downloading, and the menu with everything else.',
    facts: {
      kind: 'text · book or podcast',
      canPlay: 'yes/no',
      playing: 'yes/no',
      starting: 'yes/no · it is about to play',
      canRead: 'yes/no · there is an e-book',
      format: 'text · of the e-book, such as epub',
      onPhone: 'yes/no · it plays from this phone, not from the server',
      canDownload: 'yes/no',
      downloading: 'yes/no',
      downloaded: 'percent? · how much of it has arrived',
      missing: 'yes/no · the server can’t find its files'
    },
    act: {
      play: { label: 'Play or pause', what: 'For a podcast: the next episode', when: (facts) => facts.canPlay },
      read: { label: 'Read', what: 'Opens the e-book', when: (facts) => facts.canRead },
      download: { label: 'Download', what: 'Puts it on this phone. Asks first', when: (facts) => facts.canDownload && !facts.downloading },
      more: { label: 'More', what: 'Opens the menu: history, finished, playlists, files and so on. It is drawn as "Pick one"', when: (facts) => facts.canPlay || facts.canRead },
      explainMissing: { label: 'Missing', what: 'Says what that means', when: (facts) => facts.missing && !facts.canPlay && !facts.canRead }
    },
    states: {
      book: actions,
      playing: { ...actions, playing: true },
      'on this phone, with an e-book': { ...actions, onPhone: true, canDownload: false, canRead: true, format: 'epub' },
      downloading: { ...actions, downloading: true, downloaded: 37 },
      'only an e-book': { ...actions, canPlay: false, canRead: true, format: 'pdf' },
      missing: { ...actions, canPlay: false, canDownload: false, missing: true },
      podcast: { ...actions, kind: 'podcast', canDownload: false }
    }
  },
  'book-progress': {
    label: 'Your progress',
    what: 'Only there once you have started.',
    facts: { percent: 'percent', secondsLeft: 'seconds? · nothing for an e-book or a finished book', finished: 'yes/no', finishedOn: 'time?' },
    act: {},
    states: { listening: { percent: 39, secondsLeft: 43371, finished: false, finishedOn: null }, reading: { percent: 47, secondsLeft: null, finished: false, finishedOn: null }, finished: { percent: 100, secondsLeft: null, finished: true, finishedOn: 1766500000000 } }
  },
  'book-facts': {
    label: 'About it',
    what: 'Who wrote it, who reads it, and everything else that is known. Whatever is not known is empty.',
    facts: {
      narrators: links('of a person'),
      genres: links('of a genre'),
      authors: links('of a person'),
      podcastAuthor: 'text · of a podcast, which leads nowhere',
      series: [{ id: 'id', name: 'text', number: 'text · of the book in it, such as 3.5', path: 'text · where it leads, for a link' }],
      tags: links('of a tag'),
      year: 'text',
      seconds: 'seconds',
      publisher: 'text',
      size: 'number · in bytes',
      language: 'text',
      podcastType: 'text · episodic or serial'
    },
    act: {
      showNarrator: show('Narrator', 'narrators'),
      showGenre: show('Genre', 'genres'),
      showAuthor: show('Author', 'authors'),
      showSeries: { label: 'Series', what: 'Opens the series', of: 'series' },
      showTag: show('Tag', 'tags')
    },
    states: {
      everything: { ...about, tags: [link('Favourites', 'Favourites')] },
      'hardly anything': { ...about, narrators: [], genres: [], series: [], year: '', publisher: '', language: '' },
      podcast: { ...about, narrators: [], authors: [], podcastAuthor: 'Nora Finch', series: [], seconds: 0, podcastType: 'episodic' }
    }
  },
  'book-text': {
    label: 'Description',
    what: 'What it is about.',
    facts: { text: 'text · can be long. All in one go, as the app shows it', paragraphs: 'text · the same with an empty line between its paragraphs' },
    act: {},
    states: { short: { text, paragraphs: text }, long: { text: text.repeat(14), paragraphs: `${text}\n\n`.repeat(14).trim() } }
  },
  'book-chapters': {
    label: 'Chapters',
    what: 'All chapters of this book.',
    facts: { chapters: [{ id: 'id', title: 'text', start: 'seconds', seconds: 'seconds · how long it is' }] },
    act: { play: { label: 'Play from here', what: 'Asks first when another book is playing', of: 'chapters' } },
    states: { some: { chapters }, many: { chapters: Array.from({ length: 80 }, (_, i) => ({ ...chapters[0], id: i, title: `Chapter ${i + 1}`, start: i * 600 })) } }
  },
  'book-tracks': {
    label: 'Audio files',
    what: 'The files this book is made of.',
    facts: { tracks: [{ id: 'id', name: 'text', seconds: 'seconds' }] },
    act: {},
    states: { one: { tracks: [{ id: 1, name: 'halcyon.m4b', seconds: 71100 }] } }
  },
  'book-ebooks': {
    label: 'E-book files',
    what: 'All e-books that belong to this book.',
    facts: { files: [{ id: 'id', name: 'text', main: 'yes/no · the one that "Read" opens' }], canChange: 'yes/no · you may pick another main one' },
    act: {
      read: { label: 'Read', what: 'Opens this file', of: 'files' },
      changeMain: { label: 'Main or extra', what: 'Makes it the main e-book, or an extra one', of: 'files', when: (file, facts) => facts.canChange }
    },
    states: { two: { files: [{ id: 'f1', name: 'halcyon.epub', main: true }, { id: 'f2', name: 'map.pdf', main: false }], canChange: true }, 'read only': { files: [{ id: 'f1', name: 'halcyon.epub', main: true }], canChange: false } }
  }
}
