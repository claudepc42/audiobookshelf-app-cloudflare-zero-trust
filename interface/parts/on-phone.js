const cover = '/book_placeholder.jpg'

// Something you have downloaded, in a list
const itemFacts = {
  id: 'id',
  title: 'text',
  author: 'text',
  cover: 'picture · empty when there is none',
  kind: 'text · book or podcast',
  tracks: 'number · of its audio files, for a book',
  episodes: 'number · for a podcast',
  ebook: 'text · format of its e-book, such as epub. Empty when there is none',
  size: 'number · in bytes',
  percent: 'percent · how far you are in it',
  finished: 'yes/no'
}
const halcyon = { id: 'l1', title: 'Halcyon', author: 'Marcus Vane', cover, kind: 'book', tracks: 36, episodes: 0, ebook: '', size: 612000000, percent: 39, finished: false }
const items = [
  halcyon,
  { ...halcyon, id: 'l2', title: 'Tales of the Hedge Wizard', author: 'Elowen Marsh', tracks: 0, ebook: 'epub', size: 2400000, percent: 100, finished: true },
  { ...halcyon, id: 'l3', title: 'The Long Quiet', author: 'Nora Finch', cover: '', kind: 'podcast', tracks: 0, episodes: 4, size: 188000000, percent: 0 },
  { ...halcyon, id: 'l4', title: 'A Title So Long That It Never Fits on One Line of Any Phone', tracks: 12, ebook: 'pdf', size: 941000000, percent: 4 }
]
const many = Array.from({ length: 40 }, (_, i) => ({ ...items[i % 4], id: `m${i}`, title: `${items[i % 4].title} ${i + 1}` }))
const total = (list) => list.reduce((sum, { size }) => sum + size, 0)

const folders = [
  { id: 'internal-book', name: 'Internal App Storage', kind: 'book', ownStorage: true, items: 3 },
  { id: 'f1', name: 'Audiobooks', kind: 'book', ownStorage: false, items: 12 },
  { id: 'f2', name: 'Podcasts', kind: 'podcast', ownStorage: false, items: 0 }
]
const list = { items: [{ id: 'd1', title: 'Halcyon', percent: 47, files: 5, done: 2 }], files: ['cover.jpg', 'Halcyon 01.mp3', 'Halcyon 02.mp3', 'Halcyon 03.mp3', 'Halcyon 04.mp3'].map((name, i) => ({ id: `p${i}`, of: 'd1', name, size: 38000000, percent: [100, 100, 71, 12, 0][i], done: i < 2, failed: false })), waitingFor: null }

const track = (n) => ({ id: `t${n}`, number: n, name: `Halcyon, part ${n}.mp3`, type: 'audio/mpeg', seconds: 3540 + n * 11, size: 51000000 })
const one = {
  loading: false,
  failed: false,
  title: 'Halcyon',
  author: 'Marcus Vane',
  cover,
  kind: 'book',
  folder: 'Audiobooks',
  server: 'https://books.example.org',
  canPlay: true,
  canChange: true,
  tracks: [1, 2, 3, 4].map(track),
  episodes: [],
  ebook: { name: 'halcyon.epub', format: 'epub', type: 'application/epub+zip', size: 1400000 },
  others: [{ id: 'o1', name: 'cover.jpg', type: 'image/jpeg', size: 240000, picture: cover }, { id: 'o2', name: 'notes.txt', type: 'text/plain', size: 900, picture: '' }],
  size: 205640900,
  moved: false
}

export default {
  'downloads-page': {
    label: 'Downloads',
    what: 'Everything that is on this phone.',
    screen: true,
    facts: { loading: 'yes/no', items: [itemFacts], size: 'number · of all of it, in bytes' },
    act: { open: { label: 'Open', what: 'Shows its files', of: 'items' } },
    states: { some: { loading: false, items, size: total(items) }, many: { loading: false, items: many, size: total(many) }, none: { loading: false, items: [], size: 0 }, loading: { loading: true, items: [], size: 0 } }
  },
  'downloading-page': {
    label: 'On the way',
    what: 'What is being downloaded right now, file by file.',
    screen: true,
    facts: {
      items: [{ id: 'id', title: 'text', percent: 'percent · of all of its files', files: 'number', done: 'number · of files that are here' }],
      files: [{ id: 'id', of: 'id · of the item it belongs to', name: 'text', size: 'number · in bytes', percent: 'percent', done: 'yes/no', failed: 'yes/no' }],
      waitingFor: 'text? · why nothing comes in right now: connection, or login for the one of Cloudflare'
    },
    act: {},
    states: {
      'a book': list,
      'several things': { items: [...list.items, { id: 'd2', title: 'The Long Quiet', percent: 0, files: 1, done: 0 }], files: [...list.files, { ...list.files[4], id: 'q1', of: 'd2', name: 'pilot.mp3', failed: true }], waitingFor: null },
      'very many files': { items: [{ ...list.items[0], files: 180, done: 71 }], files: Array.from({ length: 180 }, (_, i) => ({ ...list.files[1], id: `v${i}`, name: `Halcyon ${i + 1}.mp3`, percent: i < 71 ? 100 : i < 74 ? 40 : 0, done: i < 71 })), waitingFor: null },
      'waiting for a connection': { ...list, waitingFor: 'connection' },
      'waiting for the login': { ...list, waitingFor: 'login' },
      nothing: { items: [], files: [], waitingFor: null }
    }
  },
  'local-folders-page': {
    label: 'Folders',
    what: 'The folders on this phone the app may use for downloads.',
    screen: true,
    facts: {
      folders: [{ id: 'id', name: 'text', kind: 'text · book or podcast', ownStorage: 'yes/no · the room only this app can get to. It can’t be removed', items: 'number? · how many downloads are in it. Nothing until they are counted' }],
      canAdd: 'yes/no · not on an iPhone',
      restricted: 'yes/no · on Android 10 and older, downloads go into the app’s own room unless you insist'
    },
    act: {
      open: { label: 'Open', what: 'Shows what is in it', of: 'folders' },
      explain: { label: 'What is this for?', what: 'Says what folders are good for, with a page about it' },
      add: { label: 'New folder', what: 'Lets you pick a folder on the phone, for this kind of downloads', needs: { kind: 'one of book or podcast' }, when: (facts) => facts.canAdd && !facts.restricted },
      insist: { label: 'Use folders all the same', what: 'On an old Android', when: (facts) => facts.canAdd && facts.restricted }
    },
    states: { some: { folders, canAdd: true, restricted: false }, none: { folders: [], canAdd: true, restricted: false }, 'an old Android': { folders: folders.slice(0, 1), canAdd: true, restricted: true }, 'on an iPhone': { folders: [], canAdd: false, restricted: false } }
  },
  'local-folder-page': {
    label: 'One folder',
    what: 'What is in it. :of="{ folder }"',
    screen: true,
    facts: { loading: 'yes/no', name: 'text', kind: 'text · book or podcast', ownStorage: 'yes/no', items: [itemFacts] },
    act: {
      open: { label: 'Open', what: 'Shows its files', of: 'items' },
      remove: { label: 'Remove', what: 'The app no longer uses this folder. The files stay. Asks first', when: (facts) => !facts.loading && !facts.ownStorage }
    },
    states: {
      some: { loading: false, name: 'Audiobooks', kind: 'book', ownStorage: false, items: items.filter(({ kind }) => kind === 'book') },
      'the app’s own': { loading: false, name: 'Internal App Storage', kind: 'book', ownStorage: true, items: [halcyon] },
      empty: { loading: false, name: 'Podcasts', kind: 'podcast', ownStorage: false, items: [] },
      loading: { loading: true, name: '', kind: '', ownStorage: false, items: [] }
    }
  },
  'local-item-page': {
    label: 'One download',
    what: 'The files of a downloaded book or podcast, to sort or remove them. :of="{ item }"',
    screen: true,
    facts: {
      loading: 'yes/no',
      failed: 'yes/no · it is not there',
      title: 'text',
      author: 'text',
      cover: 'picture · empty when there is none',
      kind: 'text · book or podcast',
      folder: 'text · where it is',
      server: 'text · address of the server it came from. Empty when it belongs to none',
      canPlay: 'yes/no',
      canChange: 'yes/no · its files can be moved and removed, not on an iPhone',
      tracks: [{ id: 'id', number: 'number · its place as it is saved', name: 'text', type: 'text · such as audio/mpeg', seconds: 'seconds', size: 'number · in bytes' }],
      episodes: [{ id: 'id', number: 'number', name: 'text', type: 'text', seconds: 'seconds', size: 'number · in bytes' }],
      ebook: { name: 'text', format: 'text · such as epub', type: 'text', size: 'number · in bytes' },
      others: [{ id: 'id', name: 'text', type: 'text', size: 'number · in bytes', picture: 'picture · if it is one' }],
      size: 'number · of all of it, in bytes',
      moved: 'yes/no · the tracks stand in another order than the saved one'
    },
    act: {
      play: { label: 'Play', what: 'Plays it', when: (facts) => facts.canPlay },
      remove: { label: 'Remove', what: 'Deletes all of it from this phone, not from the server. Asks first', when: (facts) => !facts.loading && !facts.failed },
      moveTrack: { label: 'Move to place', what: 'Puts the track there. The first place is 1', of: 'tracks', needs: { place: 'number' }, when: (track, facts) => facts.canChange },
      removeTrack: { label: 'Remove', what: 'Deletes this file from the phone. Asks first', of: 'tracks', when: (track, facts) => facts.canChange },
      saveOrder: { label: 'Save the order', what: 'Plays the tracks in this order from now on', when: (facts) => facts.moved },
      playEpisode: { label: 'Play', what: 'Plays this one', of: 'episodes' },
      removeEpisode: { label: 'Remove', what: 'Deletes this file from the phone. Asks first', of: 'episodes' }
    },
    states: {
      'a book': one,
      'in another order': { ...one, moved: true, tracks: [one.tracks[1], one.tracks[0], ...one.tracks.slice(2)] },
      'many tracks': { ...one, tracks: Array.from({ length: 60 }, (_, i) => track(i + 1)), ebook: null, others: [] },
      'a podcast': { ...one, title: 'The Long Quiet', author: 'Nora Finch', kind: 'podcast', canPlay: false, tracks: [], episodes: [1, 2].map((n) => ({ ...track(n), id: `e${n}`, name: `Episode ${n}` })), ebook: null },
      'only an e-book, from no server': { ...one, server: '', canPlay: false, tracks: [], others: [] },
      'on an iPhone': { ...one, canChange: false, folder: '' },
      'not there': { ...one, failed: true, title: '', author: '', cover: '', folder: '', server: '', canPlay: false, tracks: [], ebook: null, others: [], size: 0 },
      loading: { ...one, loading: true, title: '', author: '', cover: '', folder: '', server: '', canPlay: false, tracks: [], ebook: null, others: [], size: 0 }
    }
  }
}
