const playing = {
  kind: 'book',
  title: 'Halcyon',
  author: 'Marcus Vane',
  cover: '/book_placeholder.jpg',
  chapter: { number: 12, title: 'Chapter 12', start: 22500, end: 24750 },
  position: 23026,
  length: 71100,
  buffered: 23400,
  speed: 1,
  playing: true,
  waiting: false,
  locked: false,
  barShows: 'book',
  timesFollowSpeed: true,
  syncFailed: false,
  bookmarks: 2,
  sleepLeft: null,
  backSeconds: 10,
  forwardSeconds: 10
}
const free = (facts) => !facts.locked

export default {
  label: 'Mini player',
  what: 'What is playing, at the edge of every screen. Only there while something is loaded in the player.',
  facts: {
    kind: 'text · book or podcast',
    title: 'text',
    author: 'text',
    cover: 'picture · empty when there is none',
    chapter: { number: 'number · the first is 1', title: 'text', start: 'seconds', end: 'seconds' },
    position: 'seconds · changes every second',
    length: 'seconds',
    buffered: 'seconds · loaded up to here',
    speed: 'number · 1 is normal',
    playing: 'yes/no',
    waiting: 'yes/no · loading or jumping, the buttons do nothing for a moment',
    locked: 'yes/no · locked by you: only play and pause',
    barShows: 'text · book or chapter: what the progress bar should show',
    timesFollowSpeed: 'yes/no · show times as they pass at this speed',
    syncFailed: 'yes/no · your progress does not reach the server',
    bookmarks: 'number? · nothing when this can have none',
    sleepLeft: 'seconds? · nothing when no sleep timer runs',
    backSeconds: 'seconds · how far the back button jumps',
    forwardSeconds: 'seconds'
  },
  act: {
    playPause: { label: 'Play or pause', what: 'Starts and stops' },
    jumpBack: { label: 'Back', what: 'Jumps back a little', when: free },
    jumpForward: { label: 'Forward', what: 'Jumps ahead a little', when: free },
    openFull: { label: 'Open the big player', what: 'Shows the player on the whole screen' },
    showBookmarks: { label: 'Bookmarks', what: 'Opens the bookmarks', when: (facts) => free(facts) && facts.bookmarks !== null },
    showSleepTimer: { label: 'Sleep timer', what: 'Opens the sleep timer', when: free },
    explainSync: { label: 'What went wrong?', what: 'Explains why progress is not saved on the server', when: (facts) => facts.syncFailed }
  },
  states: {
    playing,
    paused: { ...playing, playing: false },
    waiting: { ...playing, waiting: true, playing: false },
    locked: { ...playing, locked: true },
    'sleep timer runs': { ...playing, sleepLeft: 1140 },
    'progress not saved': { ...playing, syncFailed: true },
    'bar shows the chapter': { ...playing, barShows: 'chapter', speed: 1.5 },
    'a podcast': { ...playing, kind: 'podcast', title: 'The Long Quiet: Pilot', chapter: null, bookmarks: null }
  }
}
