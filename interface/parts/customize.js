// Every setting there is. The same as in engine/customize.js, a check compares the two
const setting = (id, group, name, more) => ({ id, group, name, help: '', kind: 'switch', value: 'true', on: true, choices: [], choiceNames: [], from: null, to: null, locked: false, ...more })
const off = { value: 'false', on: false }
const choice = (value, choices) => ({ kind: 'choice', value, on: false, choices: Object.keys(choices), choiceNames: Object.values(choices) })
const settings = [
  setting('nhServerMode', 'server', 'NanoHive server', choice('auto', { auto: 'Automatic', show: 'Always show', hide: 'Always hide' })),
  setting('useServerLogo', 'logo', 'Use the server’s logo', off),
  setting('showHeroCarousel', 'home', 'Books in progress on Home'),
  setting('continueReadingMode', 'home', 'E-books in progress', choice('combine', { combine: 'Together with audiobooks', separate: 'On a shelf of their own', hidden: 'Hidden' })),
  setting('showCustomRecentSeries', 'home', 'A longer shelf of recent series'),
  setting('recentSeriesCount', 'home', 'How many recent series', { kind: 'number', value: '12', on: false, from: 1, to: 50 }),
  setting('showRateFinished', 'home', 'Rate what you finished', { help: 'Asks for stars for books you have finished' }),
  setting('hideHomeRecentlyAdded', 'hide-shelves', 'Hide Recently added', off),
  setting('hideHomeRecentSeries', 'hide-shelves', 'Hide Recent series', off),
  setting('hideHomeContinueSeries', 'hide-shelves', 'Hide Continue series', off),
  setting('hideHomeListenAgain', 'hide-shelves', 'Hide Listen again', off),
  setting('hideHomeDiscover', 'hide-shelves', 'Hide Discover', off),
  setting('hideHomeNewAuthors', 'hide-shelves', 'Hide New authors', off),
  setting('autoplaySeries', 'listening', 'Go on with the next book of a series', off),
  setting('crossLibrarySearch', 'listening', 'Search all libraries'),
  setting('showFinishedBookTools', 'listening', 'Tools for finished books'),
  setting('showRatings', 'ratings', 'Ratings and reviews'),
  setting('showCardRatings', 'ratings', 'Stars on covers'),
  setting('starStep', 'ratings', 'How fine the stars are', choice('0.5', { 1: 'Whole', 0.5: 'Half', 0.25: 'Quarter' })),
  setting('hideRailSeries', 'hide-tabs', 'Hide the tab Series', off),
  setting('hideRailCollections', 'hide-tabs', 'Hide the tab Collections', off),
  setting('hideRailAuthors', 'hide-tabs', 'Hide the tab Authors', off),
  setting('hideRailNarrators', 'hide-tabs', 'Hide the tab Narrators', off),
  setting('hideRailStats', 'hide-tabs', 'Hide Your stats in the menu', off)
]
const NEED_SERVER = ['useServerLogo', 'showRateFinished', 'showRatings', 'showCardRatings', 'starStep']
const shelves = ['Continue listening', 'Recently added', 'Discover'].map((name, i, all) => ({ id: name.toLowerCase().replace(' ', '-'), name, first: !i, last: i === all.length - 1 }))
const all = {
  settings,
  shelves,
  ownOrder: false,
  libraries: [
    { id: 'a', name: 'Audiobooks', ratings: true },
    { id: 'b', name: 'Podcasts', ratings: false }
  ],
  sites: [
    { id: 'goodreads', name: 'Goodreads', logo: '/booksites/goodreads.png', on: true },
    { id: 'babelio', name: 'Babelio', logo: '/booksites/babelio.png', on: false }
  ],
  ownSites: false,
  logo: '',
  canPickLogo: true,
  savingLogo: false,
  server: 'present',
  serverOn: true,
  forEveryone: false,
  savingDefaults: false,
  defaults: '',
  locks: [],
  startAt: null
}
const admin = { ...all, forEveryone: true, locks: [{ id: 'lockRatings', name: 'Ratings', on: false }] }

export default {
  label: 'Customizations',
  what: 'The settings of NanoHive’s features. They count in every theme. A theme shows its own options for colors, fonts and such next to them.',
  fallback: 'nanohive',
  holds: ['reports'],
  facts: {
    settings: [
      {
        id: 'id',
        group: 'text · server, logo, home, hide-shelves, listening, ratings or hide-tabs',
        name: 'text · in the language of the app',
        help: 'text · can be empty',
        kind: 'text · switch, choice or number',
        value: 'text · what it is now: true or false, one of the choices, or the number',
        on: 'yes/no · for a switch',
        choices: 'texts',
        choiceNames: 'texts · the same in the language of the app',
        from: 'number? · the smallest number',
        to: 'number? · the biggest',
        locked: 'yes/no · the server’s admin has switched it off for everyone'
      }
    ],
    shelves: [{ id: 'id', name: 'text', first: 'yes/no', last: 'yes/no' }],
    ownOrder: 'yes/no · you have changed the order of the shelves',
    libraries: [{ id: 'id', name: 'text', ratings: 'yes/no · books in it can be rated' }],
    sites: [{ id: 'id', name: 'text', logo: 'picture', on: 'yes/no · you can look books up there' }],
    ownSites: 'yes/no · you have picked them yourself',
    logo: 'text · address of your own logo',
    canPickLogo: 'yes/no',
    savingLogo: 'yes/no',
    server: 'text · whether there is a NanoHive server: present, absent or unknown',
    serverOn: 'yes/no · what needs that server is shown',
    forEveryone: 'yes/no · you are the admin and can set things for everyone',
    savingDefaults: 'yes/no',
    defaults: 'text · how it went: saved, not saved, cleared, not cleared, or empty',
    locks: [{ id: 'id', name: 'text', on: 'yes/no · switched off for everyone' }],
    startAt: 'text? · server: you came here for that setting, so show it first'
  },
  act: {
    toggle: { label: 'On or off', what: 'Changes it', of: 'settings', when: (one) => one.kind === 'switch' && !one.locked, or: 'set' },
    set: { label: 'Change', what: 'Takes this choice, or this number. For a switch: true or false', of: 'settings', needs: { value: 'text' }, when: (one) => one.kind !== 'switch' },
    shelfUp: { label: 'Up', what: 'Moves the shelf up', of: 'shelves', when: (shelf) => !shelf.first },
    shelfDown: { label: 'Down', what: 'Moves it down', of: 'shelves', when: (shelf) => !shelf.last },
    resetOrder: { label: 'Usual order', what: 'Forgets your order of the shelves', when: (facts) => facts.ownOrder },
    toggleRatings: { label: 'Ratings on or off', what: 'For this library', of: 'libraries' },
    toggleSite: { label: 'On or off', what: 'Shows this site on the pages of books, or not', of: 'sites' },
    resetSites: { label: 'Usual sites', what: 'Those for your language', when: (facts) => facts.ownSites },
    setLogo: { label: 'Use this logo', what: 'Takes the picture at this address. Empty takes yours away', needs: { address: 'text' } },
    pickLogo: { label: 'Pick a logo', what: 'Opens the phone’s pictures. An admin’s becomes everybody’s', when: (facts) => facts.canPickLogo && !facts.savingLogo },
    saveDefaults: { label: 'Save as the start for everyone', what: 'New users of the server begin with your settings', when: (facts) => facts.forEveryone && !facts.savingDefaults },
    clearDefaults: { label: 'Forget that', what: 'New users begin with NanoHive’s own', when: (facts) => facts.forEveryone && !facts.savingDefaults },
    toggleLock: { label: 'Off for everyone, or not', what: 'Switches the feature off for everybody on the server', of: 'locks' }
  },
  states: {
    'someone': all,
    admin,
    'no NanoHive server': { ...all, server: 'absent', serverOn: false, libraries: [], settings: settings.filter(({ id }) => !NEED_SERVER.includes(id)) },
    'locked by the admin': { ...all, settings: settings.map((one) => ({ ...one, locked: one.id === 'showRatings' })) },
    'your own choices': { ...all, ownOrder: true, ownSites: true, logo: '/book_placeholder.jpg' },
    'saving for everyone': { ...admin, savingDefaults: true },
    saved: { ...admin, defaults: 'saved' }
  }
}
