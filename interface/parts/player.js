import mini from './player-mini.js'
import { popup } from './popups.js'

const free = (facts) => !facts.locked
const { playing } = mini.states
const big = { ...playing, chapters: 32, hasNext: true, bothBars: false, from: 'server', canCast: false, casting: false, hasHistoryPage: true, marks: [1200, 22980].map((time) => ({ id: time, time })) }
const { openFull, ...both } = mini.act
const chapters = Array.from({ length: 8 }, (_, i) => ({ id: i, title: `Chapter ${i + 1}`, start: i * 2250, seconds: 2250, here: i === 3 }))
const marks = [
  { id: 1200, title: 'The letter', time: 1200, here: false },
  { id: 23026, title: 'Rook decides', time: 23026, here: true }
]
const list = { bookmarks: marks, position: 23026, speed: 1, canAdd: false, writing: false, renaming: null, draft: '', hint: '' }
const event = {
  id: 'id',
  day: 'text · Today, Yesterday, or the date',
  when: 'time',
  what: 'text · Play, Pause, Stop, Seek, Save or Sync',
  position: 'seconds · in the book',
  times: 'number · how often in a row, for Save and Sync',
  saved: 'yes/no? · it reached the server. Nothing when it was not sent',
  listened: 'seconds? · for a Pause, in the latest: how long you listened until then',
  since: 'seconds? · the same: where in the book you started'
}
const heard = [
  { id: 'h1', day: 'Today', when: 1766520000000, what: 'Pause', position: 23026, times: 1, saved: true, listened: 1260, since: 21766 },
  { id: 'h2', day: 'Today', when: 1766518740000, what: 'Play', position: 21766, times: 1, saved: null, listened: null, since: null },
  { id: 'h3', day: 'Yesterday', when: 1766430000000, what: 'Save', position: 21700, times: 4, saved: false, listened: null, since: null }
]

export default {
  'player-mini': mini,
  'player-full': {
    label: 'Big player',
    what: 'The player on the whole screen.',
    facts: {
      ...mini.facts,
      chapters: 'number · of chapters. 0 when there are none',
      hasNext: 'yes/no · there is a chapter after this one',
      bothBars: 'yes/no · show a bar for the whole book as well',
      from: 'text · phone (downloaded), server, or converted (the server changes the format on the way)',
      canCast: 'yes/no · there is something to cast to',
      casting: 'yes/no',
      hasHistoryPage: 'yes/no',
      marks: [{ id: 'id', time: 'seconds · in the book' }]
    },
    act: {
      ...both,
      collapse: { label: 'Make it small', what: 'Back to the mini player' },
      seek: { label: 'Jump to', what: 'Goes to this second of the book', needs: { position: 'number' }, when: free },
      previousChapter: { label: 'Start of the chapter', what: 'Or the chapter before, when you are at the start already', when: free },
      nextChapter: { label: 'Next chapter', what: 'Goes on with the next one', when: (facts) => free(facts) && facts.hasNext },
      openBook: { label: 'Open the book', what: 'Opens the page of the book' },
      showChapters: { label: 'Chapters', what: 'Opens the chapters', when: (facts) => facts.chapters > 0 },
      showSpeed: { label: 'Speed', what: 'Opens the speeds' },
      showHistory: { label: 'History', what: 'Opens what you have heard of it lately' },
      cast: { label: 'Cast', what: 'Starts or stops casting', when: (facts) => facts.canCast },
      lock: { label: 'Lock or unlock', what: 'Locks everything but play and pause, against pockets' },
      chapterBar: { label: 'Bar for the chapter', what: 'On or off. One of the two bars is always there', or: 'showOnBar' },
      bookBar: { label: 'Bar for the book', what: 'On or off', or: 'showOnBar' },
      showOnBar: { label: 'Book or chapter', what: 'What the bar and the times are about, for a theme that only has one bar. It does what the two above do together', needs: { what: 'one of book, chapter' }, optional: true },
      timesFollowSpeed: { label: 'Times follow the speed', what: 'On or off' },
      openHistoryPage: { label: 'All of the history', what: 'Opens the page with everything', when: (facts) => facts.hasHistoryPage },
      close: { label: 'Close the player', what: 'Stops, and puts the book away' },
      showOptions: { label: 'Options', what: 'Opens the last six as a menu, drawn as "Pick one"', optional: true }
    },
    states: {
      playing: big,
      paused: { ...big, playing: false },
      waiting: { ...big, waiting: true, playing: false },
      locked: { ...big, locked: true },
      'both bars': { ...big, barShows: 'chapter', bothBars: true },
      'sleep timer runs': { ...big, sleepLeft: 1140 },
      casting: { ...big, canCast: true, casting: true },
      'downloaded, last chapter': { ...big, from: 'phone', hasNext: false },
      'a podcast': { ...big, kind: 'podcast', title: 'The Long Quiet: Pilot', chapter: null, chapters: 0, hasNext: false, bookmarks: null, marks: [], hasHistoryPage: false },
      'progress not saved': { ...big, syncFailed: true }
    }
  },
  speed: popup({
    label: 'Speed',
    what: 'How fast it plays.',
    facts: { speed: 'number · 1 is normal', choices: [{ id: 'number · the speed', chosen: 'yes/no' }], canFaster: 'yes/no', canSlower: 'yes/no' },
    act: {
      pick: { label: 'Pick', what: 'Plays at this speed', of: 'choices' },
      faster: { label: 'Faster', what: 'By 0.1', when: (facts) => facts.canFaster },
      slower: { label: 'Slower', what: 'By 0.1', when: (facts) => facts.canSlower }
    },
    states: {
      normal: { speed: 1, choices: [0.5, 1, 1.2, 1.5, 1.7, 2, 3].map((id) => ({ id, chosen: id === 1 })), canFaster: true, canSlower: true },
      'as slow as it gets': { speed: 0.5, choices: [0.5, 1, 2].map((id) => ({ id, chosen: id === 0.5 })), canFaster: true, canSlower: false }
    }
  }),
  sleep: popup({
    label: 'Sleep timer',
    what: 'Stops playing after a while.',
    facts: { running: 'yes/no', left: 'seconds? · until it stops', automatic: 'yes/no · it was started by the automatic timer', choices: [{ id: 'number · minutes' }], hasChapter: 'yes/no · it can also stop at the end of this chapter' },
    act: {
      pick: { label: 'Start', what: 'Stops after this many minutes', of: 'choices', when: (choice, facts) => !facts.running },
      endOfChapter: { label: 'End of the chapter', what: 'Stops there', when: (facts) => !facts.running && facts.hasChapter },
      set: { label: 'Own time', what: 'Stops after as many minutes as you say', needs: { minutes: 'number' }, when: (facts) => !facts.running },
      more: { label: 'Longer', what: 'By 5 minutes', when: (facts) => facts.running },
      less: { label: 'Shorter', what: 'By 5 minutes', when: (facts) => facts.running },
      cancel: { label: 'Turn it off', what: 'Plays on. Asks first when it was the automatic one', when: (facts) => facts.running }
    },
    states: {
      off: { running: false, left: null, automatic: false, choices: [5, 10, 15, 30, 45, 60, 90].map((id) => ({ id })), hasChapter: true },
      'no chapters': { running: false, left: null, automatic: false, choices: [5, 10, 15].map((id) => ({ id })), hasChapter: false },
      running: { running: true, left: 1140, automatic: false, choices: [5, 10, 15].map((id) => ({ id })), hasChapter: true },
      'running by itself': { running: true, left: 1140, automatic: true, choices: [5, 10, 15].map((id) => ({ id })), hasChapter: true }
    }
  }),
  bookmarks: popup({
    label: 'Bookmarks',
    what: 'Places in the book you have marked.',
    facts: {
      bookmarks: [{ id: 'id', title: 'text', time: 'seconds · in the book', here: 'yes/no · you are right there' }],
      position: 'seconds · where you are',
      speed: 'number · the app shows times as they pass at this speed',
      canAdd: 'yes/no · there is none at this place yet',
      writing: 'yes/no · you are giving one a name',
      renaming: 'id? · the one that gets a new name. Nothing for a new bookmark',
      draft: 'text · what you typed',
      hint: 'text · what a new one is called when you type nothing'
    },
    act: {
      go: { label: 'Go there', what: 'Plays from there', of: 'bookmarks' },
      rename: { label: 'Rename', what: 'Lets you type a new name', of: 'bookmarks' },
      remove: { label: 'Remove', what: 'Asks first', of: 'bookmarks' },
      add: { label: 'New bookmark here', what: 'Lets you type a name', when: (facts) => facts.canAdd },
      type: { label: 'Name', what: 'Changes the name', needs: { name: 'text' }, when: (facts) => facts.writing },
      save: { label: 'Save', what: 'Saves the bookmark', when: (facts) => facts.writing },
      stop: { label: 'Don’t save', what: 'Back to the list', when: (facts) => facts.writing }
    },
    states: {
      two: list,
      none: { ...list, bookmarks: [], canAdd: true },
      'a new one': { ...list, writing: true, hint: 'Dec 25, 2026 20:15' },
      renaming: { ...list, writing: true, renaming: 1200, draft: 'The letter', hint: 'Dec 25, 2026 20:15' }
    }
  }),
  chapters: popup({
    label: 'Chapters',
    what: 'The chapters of what is playing.',
    facts: { chapters: [{ id: 'id', title: 'text', start: 'seconds', seconds: 'seconds · how long it is', here: 'yes/no · you are in this one' }], speed: 'number · the app shows times as they pass at this speed' },
    act: { go: { label: 'Go there', what: 'Plays from its start', of: 'chapters' } },
    states: { some: { chapters, speed: 1 } }
  }),
  history: popup({
    label: 'History',
    what: 'What you have heard lately, the newest first, to find the place where you fell asleep.',
    facts: { events: [event] },
    act: { go: { label: 'Go there', what: 'Plays from there', of: 'events' } },
    states: { some: { events: heard }, none: { events: [] } }
  }),
  'history-page': {
    label: 'All of the history',
    what: 'Everything you have heard of a book or an episode, the newest first. :of="{ item }"',
    screen: true,
    facts: { title: 'text', events: [event] },
    act: { go: { label: 'Go there', what: 'Plays from there', of: 'events' } },
    states: { some: { title: 'Halcyon', events: heard.map((one) => ({ ...one, listened: null, since: null })) }, none: { title: 'Halcyon', events: [] } }
  },
  'which-position': popup({
    label: 'Which position?',
    what: 'You have listened on another device, further or less far than here. Asks where to go on.',
    facts: { here: 'seconds · on this phone', server: 'seconds · on the server', serverSince: 'time? · when the server got it' },
    act: { useServer: { label: 'Use the server’s', what: 'Goes on from there' }, keepMine: { label: 'Keep mine', what: 'Goes on from here' } },
    states: { 'further there': { here: 21700, server: 23026, serverSince: 1766500000000 }, 'further here': { here: 23026, server: 21700, serverSince: null } }
  })
}
