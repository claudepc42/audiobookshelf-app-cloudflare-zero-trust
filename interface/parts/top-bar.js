const home = { back: false, signedIn: true, library: { name: 'Audiobooks', icon: 'audiobookshelf' }, logo: '', canCast: false, casting: false }

export default {
  label: 'Top bar',
  what: 'Always there. Where you are, and the ways to the library list, the search and the menu.',
  holds: ['connection', 'downloading'],
  facts: {
    back: 'yes/no · there is a screen to go back to; if not, you are on one of the main screens',
    signedIn: 'yes/no',
    library: { name: 'text', icon: 'text · name of one of the app’s library icons' },
    logo: 'picture · the logo you or the server’s admin picked. Empty: the theme has its own',
    canCast: 'yes/no · there is something to cast to',
    casting: 'yes/no'
  },
  act: {
    goBack: { label: 'Back', what: 'One screen back', when: (facts) => facts.back },
    goHome: { label: 'Home', what: 'Opens Home', when: (facts) => !facts.back, to: '/', optional: true },
    showLibraries: { label: 'Libraries', what: 'Opens the list of libraries', when: (facts) => !!facts.library },
    cast: { label: 'Cast', what: 'Plays on another device, or stops doing so', when: (facts) => facts.canCast },
    search: { label: 'Search', what: 'Opens the search', when: (facts) => facts.signedIn, to: '/search' },
    customize: { label: 'Customize', what: 'Opens the settings of NanoHive’s features', when: (facts) => facts.signedIn, to: '/settings-nanohive', optional: true },
    openMenu: { label: 'Menu', what: 'Opens the menu' }
  },
  states: {
    home,
    'another screen': { ...home, back: true },
    'signed out': { ...home, signedIn: false, library: null },
    casting: { ...home, canCast: true, casting: true },
    'your own logo': { ...home, logo: '/book_placeholder.jpg' }
  }
}
