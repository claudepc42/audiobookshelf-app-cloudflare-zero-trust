const cover = '/book_placeholder.jpg'
const episodeFacts = {
  id: 'id',
  title: 'text',
  text: 'text · what it is about',
  podcast: 'text · empty on the podcast’s own page',
  cover: 'picture · of the podcast. Empty on its own page',
  number: 'text',
  season: 'text',
  type: 'text · trailer or bonus, if it is one',
  published: 'time?',
  seconds: 'seconds · how long it is',
  secondsLeft: 'seconds? · once you have started',
  percent: 'percent',
  finished: 'yes/no',
  playing: 'yes/no',
  starting: 'yes/no · it is about to play',
  saving: 'yes/no · "finished" is being changed',
  onPhone: 'yes/no',
  canDownload: 'yes/no',
  downloading: 'yes/no',
  downloaded: 'percent? · while it comes to this phone',
  inPlaylists: 'yes/no · it can be put into a playlist',
  file: 'text · name of the file'
}
const pilot = { id: 'e1', title: 'Pilot', text: 'How it all began.', podcast: '', cover: '', number: '1', season: '1', type: '', published: 1766500000000, seconds: 2400, secondsLeft: 900, percent: 62, finished: false, playing: false, starting: false, saving: false, onPhone: false, canDownload: true, downloading: false, downloaded: null, inPlaylists: true, file: 'pilot.mp3' }
const fresh = { ...pilot, id: 'e2', title: 'The Second One', number: '2', secondsLeft: null, percent: 0 }
const elsewhere = { podcast: 'The Long Quiet', cover }

const act = {
  open: { label: 'Open', what: 'Opens the page of the episode' },
  play: { label: 'Play or pause', what: 'Plays it, or stops it when you are hearing it' },
  toggleFinished: { label: 'Finished or not', what: 'Marks it as finished, or as not finished' },
  addToPlaylist: { label: 'Add to a playlist', what: 'Asks which one', when: (episode) => episode.inPlaylists },
  download: { label: 'Download', what: 'Puts it on this phone', when: (episode) => episode.canDownload && !episode.downloading }
}
const openPodcast = { label: 'Open the podcast', what: 'Opens the page of the podcast', when: (episode) => !!episode.podcast }
const each = (actions) => Object.fromEntries(Object.entries(actions).map(([name, entry]) => [name, { ...entry, of: 'entries' }]))
const named = (chosen, all) => Object.entries(all).map(([id, name]) => ({ id, name, chosen: id === chosen }))
const list = {
  filters: named('all', { all: 'Show All', incomplete: 'Incomplete', inProgress: 'In Progress', complete: 'Complete', downloaded: 'Downloaded' }),
  sorts: named('publishedAt', { publishedAt: 'Pub Date', title: 'Title', season: 'Season', episode: 'Episode', 'audioFile.metadata.filename': 'Filename' }),
  entries: [pilot, fresh, { ...fresh, id: 'e3', title: 'Finished and Here', percent: 100, finished: true, onPhone: true, canDownload: false }],
  total: 24,
  filter: 'all',
  filtered: false,
  sortedBy: 'Pub Date',
  descending: true,
  admin: true,
  looking: false,
  queued: 0,
  arriving: []
}

export default {
  'episode-row': {
    label: 'Episode',
    what: 'One episode in a list: on the page of its podcast, or among the newest of all podcasts.',
    facts: episodeFacts,
    act: { ...act, openPodcast },
    states: {
      started: pilot,
      new: fresh,
      playing: { ...pilot, playing: true },
      finished: { ...pilot, finished: true, percent: 100, secondsLeft: null },
      downloading: { ...fresh, downloading: true, downloaded: 64 },
      'on this phone': { ...fresh, onPhone: true, canDownload: false },
      'with its podcast': { ...fresh, ...elsewhere },
      trailer: { ...fresh, number: '', season: '', type: 'trailer' }
    }
  },
  'book-episodes': {
    label: 'Episodes',
    what: 'All episodes of the podcast this page is about.',
    facts: {
      entries: [episodeFacts],
      total: 'number · of all episodes, also those a filter leaves out',
      filter: 'text · all, incomplete, inProgress, complete or downloaded',
      filters: [{ id: 'id', name: 'text · in the language of the app', chosen: 'yes/no' }],
      filtered: 'yes/no · some are left out',
      sortedBy: 'text · in the language of the app',
      sorts: [{ id: 'id', name: 'text · in the language of the app', chosen: 'yes/no' }],
      descending: 'yes/no',
      admin: 'yes/no',
      looking: 'yes/no · the server is looking for new ones',
      queued: 'number · of episodes the server is going to download',
      arriving: 'texts · titles of those it is downloading right now'
    },
    act: {
      ...each(act),
      showFilter: { label: 'Filter', what: 'Opens the filters', or: 'filterBy' },
      filterBy: { label: 'Only these', what: 'Takes this filter, for a theme that has them all in a list of its own', of: 'filters', optional: true },
      showSort: { label: 'Sort', what: 'Opens the ways to sort', or: 'sortBy' },
      sortBy: { label: 'In this order', what: 'Sorts like that. The one it is sorted by already turns around', of: 'sorts', optional: true },
      lookForNew: { label: 'Look for new ones', what: 'Asks the podcast’s feed, and shows what is new', when: (facts) => facts.admin && !facts.looking },
      clearQueue: { label: 'Clear the queue', what: 'The server forgets what it was going to download. Asks first', when: (facts) => facts.admin && facts.queued > 0 }
    },
    states: { some: list, 'none match': { ...list, entries: [], filter: 'downloaded', filtered: true }, 'the server is downloading': { ...list, queued: 3, arriving: ['The Third One'] }, 'not an admin': { ...list, admin: false } }
  },
  latest: {
    label: 'Latest episodes',
    what: 'The newest episodes of all podcasts in this library.',
    facts: { entries: [episodeFacts], loading: 'yes/no' },
    act: { ...each(act), openPodcast: { ...openPodcast, of: 'entries' } },
    states: { some: { entries: [{ ...pilot, ...elsewhere }, { ...fresh, ...elsewhere }], loading: false }, none: { entries: [], loading: false }, loading: { entries: [], loading: true } }
  }
}
