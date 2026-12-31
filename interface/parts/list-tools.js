const library = { screen: 'library', podcasts: false, title: 'Books', total: 214, hasViews: true, rows: false, canArrange: true, filtered: false, sortedBy: 'media.metadata.title', descending: false, canFold: true, folded: false, canDownload: false, canTidy: false }
const plain = { ...library, hasViews: false, canArrange: false, canFold: false }

export default {
  label: 'List tools',
  what: 'What you can do with the list on this screen: Library, Series, Collections, Playlists, Authors, and the books of one series.',
  facts: {
    screen: 'text · library, series, collections, playlists, authors, narrators or one-series',
    podcasts: 'yes/no · this library holds podcasts',
    title: 'text · the name of the series, or what the entries are called in the language of the app',
    total: 'number · of entries',
    hasViews: 'yes/no · the list can be shown as a grid or as rows',
    rows: 'yes/no · it is shown as rows',
    canArrange: 'yes/no · the list can be filtered and sorted',
    filtered: 'yes/no · a filter is on',
    sortedBy: 'text · one of the ways in the pop-up for sorting',
    descending: 'yes/no · from the end to the start',
    canFold: 'yes/no · the books of a series can be folded into one entry',
    folded: 'yes/no · they are',
    canDownload: 'yes/no · all of it can be downloaded',
    canTidy: 'yes/no · these are the authors, and you may remove those without books'
  },
  act: {
    changeView: { label: 'Grid or list', what: 'Changes between the two', when: (facts) => facts.hasViews },
    showFilter: { label: 'Filter', what: 'Opens the filters', when: (facts) => facts.canArrange },
    showSort: { label: 'Sort', what: 'Opens the ways to sort', when: (facts) => facts.canArrange },
    fold: { label: 'Collapse series', what: 'Folds each series into one entry, or unfolds them', when: (facts) => facts.canFold },
    download: { label: 'Download all', what: 'Downloads the books of the series you don’t have yet. Asks first', when: (facts) => facts.canDownload },
    tidy: { label: 'Tidy authors', what: 'Shows authors without books, to remove them', when: (facts) => facts.canTidy }
  },
  states: {
    library,
    'filtered, as rows': { ...library, rows: true, filtered: true, folded: true },
    'one series': { ...plain, screen: 'one-series', title: 'Meridian Fleet', total: 21, hasViews: true, canFold: true, canDownload: true },
    'all series': { ...plain, screen: 'series', title: 'Series', total: 38 },
    'authors, as an admin': { ...plain, screen: 'authors', title: 'Authors', total: 20, canTidy: true },
    podcasts: { ...library, podcasts: true, title: 'Podcasts', canFold: false }
  }
}
