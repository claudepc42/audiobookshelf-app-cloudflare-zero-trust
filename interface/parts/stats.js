import { popup } from './popups.js'

const cover = '/book_placeholder.jpg'
const week = Array.from({ length: 7 }, (_, i) => ({ id: `2026-12-${19 + i}`, day: 1766120400000 + i * 86400000, seconds: [5400, 0, 7200, 1800, 3600, 9000, 2700][i] }))
const numbers = { loading: false, finished: 47, days: 212, minutes: 31440, inARow: 5, week, sessions: [{ id: 's1', title: 'Halcyon', when: 1766518000000, seconds: 3600 }], yearIsOver: true }
const people = [
  { id: 'u1', name: 'mara', photo: '', seconds: 32400 },
  { id: 'u2', name: 'jonas', photo: cover, seconds: 21600 },
  { id: 'u3', name: 'mia', photo: '', seconds: 0 }
]
const ranking = { admin: true, sharing: true, loading: false, joining: false, period: 'week', people, total: 54000, active: 2, average: 27000 }
const none = { ...ranking, admin: false, people: [], total: 0, active: 0, average: 0 }
const reports = [
  { id: 'r1', book: 'Halcyon', path: '/item/b1', reason: 'chapters', by: 'jonas', when: 1766500000000, note: 'Chapter 12 starts in the middle of 11', busy: false },
  { id: 'r2', book: 'Goblin Tax', path: '/item/b2', reason: 'quality', by: '', when: null, note: '', busy: true }
]
const year = { year: 2026, shown: false, loading: false, seconds: null, sessions: null, finished: null, listened: null, authors: [], genres: [], narrator: null, month: null, longest: null, covers: [], pictures: [] }
const told = {
  seconds: 1123200,
  sessions: 412,
  finished: 24,
  listened: 31,
  authors: [{ id: 'Marcus Vane', name: 'Marcus Vane', seconds: 421000 }, { id: 'Elowen Marsh', name: 'Elowen Marsh', seconds: 198000 }, { id: 'Priya Vance', name: 'Priya Vance', seconds: 91000 }],
  genres: [{ id: 'Military', name: 'Military', seconds: 421000 }, { id: 'Fantasy', name: 'Fantasy', seconds: 260000 }],
  narrator: { name: 'Owen Tate', seconds: 402000 },
  month: { start: 1772341200000, seconds: 160000 },
  longest: { title: 'Halcyon', seconds: 71100 },
  covers: Array(7).fill(cover),
  pictures: [{ id: 'mine', picture: cover, number: 1, versions: 3 }, { id: 'short', picture: cover, number: 1, versions: 1 }]
}

export default {
  'stats-page': {
    label: 'Your statistics',
    what: 'What you have listened to, with NanoHive’s parts around it.',
    holds: ['year-review', 'finished-tools', 'library-numbers', 'ranking'],
    facts: {
      loading: 'yes/no',
      finished: 'number · of books and episodes',
      days: 'number · on which you listened',
      minutes: 'number · in all',
      inARow: 'number · of days without a gap until now',
      week: [{ id: 'id · the day, such as 2026-12-25', day: 'time', seconds: 'seconds · you listened' }],
      sessions: [{ id: 'id', title: 'text', when: 'time', seconds: 'seconds · you listened' }],
      yearIsOver: 'yes/no · it is December or January, when the look back on the year goes first'
    },
    act: {},
    states: { some: numbers, 'nothing yet': { ...numbers, finished: 0, days: 0, minutes: 0, inARow: 0, week: week.map((day) => ({ ...day, seconds: 0 })), sessions: [] }, loading: { ...numbers, loading: true, days: 0, minutes: 0, sessions: [] } }
  },
  'year-review': {
    label: 'Your year',
    what: 'Looks back on the year: in numbers, for the theme to tell, and as pictures the app has made for sharing. The server is only asked when you want to see it.',
    facts: {
      year: 'number',
      shown: 'yes/no · you have asked for it',
      loading: 'yes/no · the numbers are on their way',
      seconds: 'seconds? · you listened. This and everything below is empty until the numbers are there. Shown, not loading and still empty: the server did not answer',
      sessions: 'number?',
      finished: 'number? · of books',
      listened: 'number? · of books you listened to',
      authors: [{ id: 'id', name: 'text', seconds: 'seconds' }],
      genres: [{ id: 'id', name: 'text', seconds: 'seconds' }],
      narrator: { name: 'text', seconds: 'seconds' },
      month: { start: 'time · its first day', seconds: 'seconds' },
      longest: { title: 'text', seconds: 'seconds' },
      covers: 'pictures · of books you finished, then of others you listened to',
      pictures: [
        {
          id: 'id · mine, short or server. The one about the server is only for admins',
          picture: 'picture · empty while it is being made',
          number: 'number · which of its versions it is',
          versions: 'number'
        }
      ]
    },
    act: {
      show: { label: 'Look back', what: 'Shows the year, or puts it away again' },
      refresh: { label: 'Again', what: 'Asks the server anew', when: (facts) => facts.shown && !facts.loading },
      share: { label: 'Share', what: 'Hands this picture to the phone, for another app', of: 'pictures', when: (one) => !!one.picture },
      other: { label: 'Another version', what: 'Of this picture. After the last one comes the first', of: 'pictures', when: (one) => !!one.picture && one.versions > 1 }
    },
    states: { 'put away': year, shown: { ...year, ...told, shown: true }, 'the server too': { ...year, ...told, shown: true, pictures: [...told.pictures, { id: 'server', picture: '', number: 1, versions: 3 }] }, 'nothing heard': { ...year, shown: true, seconds: 0, sessions: 0, finished: 0, listened: 0, pictures: told.pictures.map((one) => ({ ...one, picture: '' })) }, loading: { ...year, shown: true, loading: true }, 'no answer': { ...year, shown: true, pictures: told.pictures.map((one) => ({ ...one, picture: '' })) } }
  },
  'finished-tools': {
    label: 'Finished books',
    what: 'To correct when you finished a book, and to finish those you left just before the end.',
    fallback: 'nanohive',
    facts: {
      finished: [{ id: 'id', title: 'text', cover: 'picture', when: 'time?' }],
      almost: [{ id: 'id', title: 'text', cover: 'picture', percent: 'percent' }]
    },
    act: {
      changeDate: { label: 'Finished on', what: 'Changes the date. A theme may leave that to the page of the book', of: 'finished', needs: { day: 'time' }, optional: true },
      finish: { label: 'Mark as finished', what: 'Finishes it for good', of: 'almost' }
    },
    states: {
      both: { finished: [{ id: 'f1', title: 'Halcyon', cover, when: 1766500000000 }], almost: [{ id: 'a1', title: 'Tales of the Hedge Wizard', cover, percent: 97 }] },
      'only finished': { finished: [{ id: 'f1', title: 'Halcyon', cover, when: null }], almost: [] }
    }
  },
  'library-numbers': {
    label: 'The library in numbers',
    what: 'All libraries of books together. Only for admins.',
    fallback: 'nanohive',
    facts: { books: 'number', authors: 'number', series: 'number', genres: 'number', seconds: 'seconds · how long all of them are', size: 'number · in bytes' },
    act: {},
    states: { some: { books: 214, authors: 96, series: 38, genres: 21, seconds: 9120000, size: 98000000000 } }
  },
  ranking: {
    label: 'Who listens how much',
    what: 'Everyone on the server, the most eager first. If you are no admin, you only see those who share theirs, once you share yours.',
    fallback: 'nanohive',
    facts: {
      admin: 'yes/no',
      sharing: 'yes/no · you see the ranking. If not, ask whether to share',
      loading: 'yes/no',
      joining: 'yes/no · your numbers are on the way',
      period: 'text · week, month, year or all',
      people: [{ id: 'id', name: 'text', photo: 'picture · empty when there is none', seconds: 'seconds · in this period' }],
      total: 'seconds',
      active: 'number · of people who listened at all',
      average: 'seconds · of those'
    },
    act: {
      setPeriod: { label: 'Period', what: 'Changes the period', needs: { period: 'one of week, month, year or all' }, when: (facts) => facts.people.length > 0 },
      share: { label: 'Share mine', what: 'Sends how long you listened on which day to the server, for the others to see', when: (facts) => !facts.sharing },
      stop: { label: 'Stop sharing', what: 'Takes your numbers off the server', when: (facts) => !facts.admin && facts.sharing && !facts.loading }
    },
    states: { admin: ranking, 'not sharing': { ...none, sharing: false }, 'waiting for others': none, sharing: { ...ranking, admin: false }, loading: { ...none, loading: true } }
  },
  'account-page': {
    label: 'Your account',
    what: 'Who you are and which server you are on.',
    holds: ['my-photo'],
    facts: { name: 'text', server: 'text · its address', version: 'text · of the server', admin: 'yes/no' },
    act: {
      switchServer: { label: 'Switch server or user', what: 'Signs you out here' }
    },
    states: { admin: { name: 'mara', server: 'https://books.example.org', version: '2.36.0', admin: true }, 'someone else': { name: 'jonas', server: 'https://books.example.org', version: '', admin: false } }
  },
  'my-photo': {
    label: 'My photo',
    what: 'Your own photo, for the ranking and the reviews.',
    fallback: 'nanohive',
    facts: { photo: 'picture · empty when there is none', everyone: 'yes/no · everybody will see it. If not, only you, on this phone', saving: 'yes/no' },
    act: { pick: { label: 'Pick a photo', what: 'Opens the phone’s pictures', when: (facts) => !facts.saving }, remove: { label: 'Remove it', what: 'Takes it away', when: (facts) => !!facts.photo && !facts.saving } },
    states: { none: { photo: '', everyone: true, saving: false }, one: { photo: cover, everyone: false, saving: false }, saving: { photo: '', everyone: true, saving: true } }
  },
  reports: {
    label: 'Reported problems',
    what: 'The way to what people have reported. Only for admins, next to what they can set for everyone.',
    fallback: 'nanohive',
    facts: {},
    act: { open: { label: 'Reported problems', what: 'Opens the list' } },
    states: { always: {} }
  },
  'reports-list': {
    ...popup({
      label: 'Reported problems: the list',
      what: 'Opens with the button above.',
      facts: {
        loading: 'yes/no',
        reports: [{ id: 'id', book: 'text · its title', path: 'text · where it leads, for a link', reason: 'text · missing, quality, play, wrong, chapters or other', by: 'text · who reported it', when: 'time?', note: 'text', busy: 'yes/no · it is being taken off' }]
      },
      act: {
        openBook: { label: 'Open the book', what: 'Opens its page', of: 'reports' },
        resolve: { label: 'Done', what: 'Takes it off the list', of: 'reports', when: (report) => !report.busy }
      },
      states: { some: { loading: false, reports }, none: { loading: false, reports: [] }, loading: { loading: true, reports: [] } }
    }),
    fallback: 'nanohive'
  }
}
