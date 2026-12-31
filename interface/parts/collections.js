const cover = '/book_placeholder.jpg'
const entryFacts = {
  id: 'id',
  kind: 'text · book or episode',
  title: 'text',
  author: 'text',
  cover: 'picture',
  seconds: 'seconds · how long it is',
  percent: 'percent',
  finished: 'yes/no',
  downloaded: 'yes/no',
  canPlay: 'yes/no',
  playing: 'yes/no',
  starting: 'yes/no · it is about to play',
  hasMenu: 'yes/no · there is a menu with more'
}
const one = { id: 'p1', kind: 'book', title: 'Halcyon', author: 'Marcus Vane', cover, seconds: 71100, percent: 39, finished: false, downloaded: false, canPlay: true, playing: false, starting: false, hasMenu: false }
const entries = [one, { ...one, id: 'p2', title: 'Tales of the Hedge Wizard', author: 'Elowen Marsh', percent: 100, finished: true, downloaded: true }]
const page = { name: 'Space Opera Nights', description: 'For long drives.', covers: [cover, cover], seconds: 142200, entries, canPlay: true, playing: false, starting: false, busy: false }

const facts = {
  name: 'text',
  description: 'text · can be empty',
  covers: 'pictures · of its first entries, up to ten',
  seconds: 'seconds · how long all of it is',
  entries: [entryFacts],
  canPlay: 'yes/no · there is something to play in it',
  playing: 'yes/no · something of it',
  starting: 'yes/no',
  busy: 'yes/no · something is being saved'
}
const act = {
  play: { label: 'Play or pause', what: 'Plays the next one you haven’t finished', when: (facts) => facts.canPlay },
  open: { label: 'Open', what: 'Opens the page of this entry', of: 'entries' },
  playOne: { label: 'Play or pause', what: 'Plays this one', of: 'entries', when: (entry) => entry.canPlay }
}
const more = { label: 'More', what: 'Opens the menu of this entry, drawn as "Pick one". From there it can be taken off the list', of: 'entries', when: (entry) => entry.hasMenu }

export default {
  collection: {
    label: 'Page of a collection',
    what: 'The books someone has put together.',
    facts: { ...facts, icon: 'text · name of a Material symbol that fits', color: 'text · as #rrggbb' },
    act,
    states: { some: { ...page, icon: 'rocket_launch', color: '#3b5bd9' }, playing: { ...page, icon: 'rocket_launch', color: '#3b5bd9', playing: true }, empty: { ...page, icon: 'library_books', color: '#5c5048', description: '', covers: [], seconds: 0, entries: [], canPlay: false } }
  },
  playlist: {
    label: 'Page of a playlist',
    what: 'The books or episodes you have put together.',
    facts,
    act: { ...act, more },
    states: { books: { ...page, entries: entries.map((entry) => ({ ...entry, hasMenu: true })) }, saving: { ...page, busy: true }, empty: { ...page, description: '', covers: [], seconds: 0, entries: [], canPlay: false } }
  },
  'entry-row': {
    label: 'Entry of a collection or playlist',
    what: 'One of them, in the list on that page.',
    facts: entryFacts,
    act: {
      open: { label: 'Open', what: 'Opens its page' },
      play: { label: 'Play or pause', what: 'Plays it, or stops it when you are hearing it', when: (entry) => entry.canPlay },
      more: { label: 'More', what: 'Opens its menu', when: (entry) => entry.hasMenu }
    },
    states: { 'in progress': one, finished: entries[1], playing: { ...one, playing: true }, 'in a playlist': { ...one, hasMenu: true }, 'nothing to play': { ...one, canPlay: false } }
  }
}
