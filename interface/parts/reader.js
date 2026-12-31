const choice = (id, name, value, choices) => ({ id, name, kind: 'choice', value: String(value), choices: Object.keys(choices), choiceNames: Object.values(choices), from: null, to: null, step: null })
const number = (id, name, value, from, to) => ({ id, name, kind: 'number', value: String(value), choices: [], choiceNames: [], from, to, step: 5 })
const settings = [
  choice('theme', 'Theme', 'dark', { black: 'Black', dark: 'Dark', light: 'Light' }),
  choice('font', 'Font family', 'serif', { 'sans-serif': 'Sans', serif: 'Serif' }),
  number('fontScale', 'Font scale', 100, 5, 300),
  number('lineSpacing', 'Line spacing', 115, 100, 300),
  number('textStroke', 'Font Boldness', 0, 0, 300),
  choice('spread', 'Layout', 'auto', { none: 'Single page', auto: 'Auto' }),
  choice('navigateWithVolume', 'Navigate with volume keys', 'enabled', { enabled: 'On', mirrored: 'Mirrored', none: 'Off' }),
  choice('navigateWithVolumeWhilePlaying', 'Allow volume keys to navigate while playing', false, { true: 'On', false: 'Off' }),
  choice('keepScreenAwake', 'Keep screen awake', false, { true: 'On', false: 'Off' })
]
const contents = [
  { id: 'c1', name: 'The Hedge', depth: 0, here: false },
  { id: 'c2', name: 'In Which Nobody Listens', depth: 1, here: true },
  { id: 'c3', name: 'Chapter Two: A Title So Long That It Runs Over Two Lines', depth: 0, here: false }
]
const book = { open: true, title: 'Tales of the Hedge Wizard', cover: '/book_placeholder.jpg', kind: 'epub', loading: false, page: 41, pages: 312, percent: 13, tools: false, contents, details: [], settings }

export default {
  reader: {
    label: 'E-book reader',
    what: 'Lies over everything while you read. The app draws the page of the book itself and turns it when you swipe. It goes where the piece says <slot />, exactly as big as the room it gets there.',
    frame: true,
    facts: {
      open: 'yes/no',
      title: 'text',
      cover: 'picture · empty when there is none',
      kind: 'text · epub, pdf, comic or mobi',
      loading: 'yes/no · the page is on its way',
      page: 'number? · where you are. For an epub it is a place in the text, and the same on every screen. Nothing for a mobi, which is one long page',
      pages: 'number?',
      percent: 'percent?',
      tools: 'yes/no · you have tapped on the page: time to show your buttons, if they are not there all the time. The phone’s own bar at the top stays where it is',
      contents: [{ id: 'id', name: 'text', depth: 'number · 0 for a chapter, 1 for a part of it, and so on', here: 'yes/no' }],
      details: [{ id: 'id', name: 'text', value: 'text' }],
      settings: [
        {
          id: 'id',
          name: 'text · in the language of the app',
          kind: 'text · choice or number',
          value: 'text',
          choices: 'texts',
          choiceNames: 'texts · the same in the language of the app',
          from: 'number?',
          to: 'number?',
          step: 'number?'
        }
      ]
    },
    act: {
      next: { label: 'Next page', what: 'Turns the page', when: (facts) => facts.kind !== 'mobi' },
      previous: { label: 'Page before', what: 'Turns it back', when: (facts) => facts.kind !== 'mobi' },
      go: { label: 'Go there', what: 'Opens this chapter, or this page of a comic', of: 'contents' },
      set: { label: 'Change', what: 'Takes this choice or number', of: 'settings', needs: { value: 'text' } },
      toggleTools: { label: 'Buttons', what: 'The same as a tap on the page', optional: true },
      close: { label: 'Close', what: 'Puts the book away. The back button does the same' }
    },
    states: {
      epub: book,
      'with the buttons': { ...book, tools: true },
      'an epub that has just been opened': { ...book, loading: true, page: 0, pages: 0, percent: 13, contents: [] },
      pdf: { ...book, title: 'A Map', kind: 'pdf', page: 3, pages: 12, percent: 17, contents: [], settings: [] },
      comic: { ...book, title: 'The Tax Goblins', kind: 'comic', page: 2, pages: 3, percent: 33, contents: ['001.jpg', '002.jpg', '003.jpg'].map((name, i) => ({ id: i + 1, name, depth: 0, here: i === 1 })), details: [{ id: 'Writer', name: 'Writer', value: 'Marcus Vane' }, { id: 'Year', name: 'Year', value: '2021' }], settings: [] },
      mobi: { ...book, kind: 'mobi', page: null, pages: null, percent: null, contents: [], settings: [] },
      closed: { ...book, open: false }
    }
  }
}
