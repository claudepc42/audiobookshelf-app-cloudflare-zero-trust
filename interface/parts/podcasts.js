const cover = '/book_placeholder.jpg'

const page = {
  title: 'The Second One',
  podcast: 'The Long Quiet',
  cover,
  published: 1766500000000,
  number: '2',
  season: '1',
  type: '',
  seconds: 2400,
  percent: 0,
  secondsLeft: null,
  finished: false,
  finishedOn: null,
  playing: false,
  starting: false,
  busy: false,
  onPhone: false,
  canDownload: true,
  downloading: false,
  downloaded: null,
  text: [
    { id: 0, kind: 'words', text: 'Nora walks out onto the ice, and somebody answers. With', at: null, address: '' },
    { id: 1, kind: 'link', text: 'the map she used', at: null, address: 'https://example.org/map' },
    { id: 2, kind: 'line', text: '', at: null, address: '' },
    { id: 3, kind: 'moment', text: '00:00', at: 0, address: '' },
    { id: 4, kind: 'words', text: 'What came before', at: null, address: '' },
    { id: 5, kind: 'line', text: '', at: null, address: '' },
    { id: 6, kind: 'moment', text: '12:34', at: 754, address: '' },
    { id: 7, kind: 'words', text: 'The first answer', at: null, address: '' }
  ]
}
const started = { ...page, percent: 62, secondsLeft: 900 }

const hit = { id: 1, title: 'The Long Quiet', author: 'Nora Finch', cover, genres: ['Fiction', 'Drama'], episodes: 24 }
const search = { text: '', searched: '', online: true, busy: false, hits: [], picked: false }

const form = {
  title: 'The Long Quiet',
  author: 'Nora Finch',
  feed: 'https://example.org/feed.xml',
  genres: [{ id: 'Fiction', name: 'Fiction' }, { id: 'Drama', name: 'Drama' }],
  text: 'A station on the ice, and a voice that should not be there.',
  picture: cover,
  folders: [{ id: 'f1', name: '/podcasts', chosen: true }, { id: 'f2', name: '/more', chosen: false }],
  path: '/podcasts/The Long Quiet',
  autoDownload: false,
  busy: false
}

export default {
  'episode-page': {
    label: 'One episode',
    what: 'The page of an episode of a podcast. :of="{ podcast, episode }"',
    screen: true,
    facts: {
      title: 'text',
      podcast: 'text · what the podcast is called',
      cover: 'picture · of the podcast. Empty when there is none',
      published: 'time?',
      number: 'text',
      season: 'text',
      type: 'text · trailer or bonus, if it is one',
      seconds: 'seconds · how long it is',
      percent: 'percent',
      secondsLeft: 'seconds? · once you have started',
      finished: 'yes/no',
      finishedOn: 'time?',
      playing: 'yes/no',
      starting: 'yes/no · it is about to play',
      busy: 'yes/no · something is being changed',
      onPhone: 'yes/no',
      canDownload: 'yes/no',
      downloading: 'yes/no',
      downloaded: 'percent? · how much of it has arrived',
      text: [
        {
          id: 'id',
          kind: 'text · words, link, moment (a time in the episode) or line (a new line begins)',
          text: 'text · as it is written. One after the other they make the whole description',
          at: 'seconds? · for a moment',
          address: 'text · for a link'
        }
      ]
    },
    act: {
      play: { label: 'Play or pause', what: 'Plays it, or stops it when you are hearing it' },
      download: { label: 'Download', what: 'Puts it on this phone', when: (facts) => facts.canDownload && !facts.downloading },
      more: { label: 'More', what: 'Opens the menu: finished, playlists, deleting and so on. It is drawn as "Pick one"' },
      openPodcast: { label: 'Open the podcast', what: 'Opens its page' },
      playFrom: { label: 'Play from here', what: 'Plays from this moment on', of: 'text', when: (piece) => piece.kind === 'moment' },
      follow: { label: 'Open the link', what: 'Opens it in the browser', of: 'text', when: (piece) => piece.kind === 'link' }
    },
    states: {
      new: page,
      started,
      playing: { ...started, playing: true },
      finished: { ...page, percent: 100, finished: true, finishedOn: 1766500000000, onPhone: true, canDownload: false },
      downloading: { ...page, downloading: true, downloaded: 37 },
      trailer: { ...page, number: '', season: '', type: 'trailer', text: [] },
      'being changed': { ...started, busy: true }
    }
  },
  'add-podcast-page': {
    label: 'Add a podcast',
    what: 'Finds podcasts and adds them to the server. Only for admins.',
    screen: true,
    holds: ['podcast-form'],
    facts: {
      text: 'text · what you typed: words, or the address of a feed',
      searched: 'text · what these hits are for. Empty before you have searched',
      online: 'yes/no',
      busy: 'yes/no · the server is looking',
      hits: [{ id: 'id', title: 'text', author: 'text', cover: 'picture · empty when there is none', genres: 'texts', episodes: 'number' }],
      picked: 'yes/no · one is picked, and the form for it is there instead of the hits'
    },
    act: {
      type: { label: 'Words or a feed', what: 'Changes it', needs: { text: 'text' }, when: (facts) => !facts.picked && facts.online },
      search: { label: 'Search', what: 'Looks for these words, or opens the feed', when: (facts) => !facts.picked && facts.online && !facts.busy },
      pick: { label: 'This one', what: 'Opens the form for it', of: 'hits', when: (hit, facts) => !facts.picked },
      back: { label: 'Back', what: 'To the hits', when: (facts) => facts.picked }
    },
    states: {
      'nothing yet': search,
      hits: { ...search, text: 'quiet', searched: 'quiet', hits: [hit, { ...hit, id: 2, title: 'Quiet Please', author: 'Someone Else', cover: '', genres: [], episodes: 3 }] },
      'no hits': { ...search, text: 'zzzz', searched: 'zzzz' },
      looking: { ...search, text: 'quiet', busy: true },
      'no network': { ...search, online: false },
      picked: { ...search, text: 'quiet', searched: 'quiet', hits: [hit], picked: true }
    }
  },
  'podcast-form': {
    label: 'A new podcast',
    what: 'What the server should know about it. It comes filled in.',
    facts: {
      title: 'text',
      author: 'text',
      feed: 'text · its address, which stays as it is',
      genres: [{ id: 'id', name: 'text' }],
      text: 'text · what it is about',
      picture: 'picture · empty when there is none',
      folders: [{ id: 'id', name: 'text · where it is on the server', chosen: 'yes/no' }],
      path: 'text · where its episodes go. It follows from the folder and the title',
      autoDownload: 'yes/no · the server fetches new episodes by itself',
      busy: 'yes/no'
    },
    act: {
      typeTitle: { label: 'Title', what: 'Changes it', needs: { text: 'text' } },
      typeAuthor: { label: 'Author', what: 'Changes it', needs: { text: 'text' } },
      typeText: { label: 'Description', what: 'Changes it', needs: { text: 'text' } },
      addGenre: { label: 'Add a genre', what: 'Puts it on the list', needs: { name: 'text' } },
      removeGenre: { label: 'Take it off', what: 'Takes this genre away', of: 'genres' },
      pickFolder: { label: 'This folder', what: 'Puts the podcast there', of: 'folders' },
      toggleAutoDownload: { label: 'Fetch new episodes', what: 'By itself, or not' },
      create: { label: 'Add it', what: 'Adds the podcast to the server and opens its page', when: (facts) => !facts.busy }
    },
    states: { filled: form, 'hardly anything': { ...form, author: '', genres: [], text: '', picture: '', autoDownload: true }, adding: { ...form, busy: true } }
  }
}
