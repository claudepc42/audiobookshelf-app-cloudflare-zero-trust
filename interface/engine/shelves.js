import { app } from './app'

/* The shelves of Home in the order you gave them, without the ones you have hidden. The keys are the same in every language
   and stay as they are: they are saved in your settings (homeOrder), and on the NanoHive server for everyone. */
export const SHELVES = ['continue-listening', 'recently-added', 'recent-series', 'continue-series', 'listen-again', 'discover', 'new-authors']

const HIDDEN_BY = {
  'recently-added': 'hideHomeRecentlyAdded',
  'continue-series': 'hideHomeContinueSeries',
  'listen-again': 'hideHomeListenAgain',
  discover: 'hideHomeDiscover',
  'new-authors': 'hideHomeNewAuthors'
}

// NanoHive's own shelf of recent series takes the place of the official one
export const ownRecentSeries = () => {
  const { showCustomRecentSeries, customSeriesCards, hideHomeRecentSeries } = app.store.state.nhSettings
  return showCustomRecentSeries && customSeriesCards !== false && !hideHomeRecentSeries
}

// keyOf: which of the shelves above this one is, or null for any other
export function arrangeShelves(shelves, keyOf) {
  const settings = app.store.state.nhSettings
  const visible = (shelf) => {
    const key = keyOf(shelf)
    if (key === 'recent-series') return !settings.hideHomeRecentSeries && !(settings.showCustomRecentSeries && settings.customSeriesCards !== false)
    return !settings[HIDDEN_BY[key]]
  }
  // Books in progress are a part of their own unless you want them as two ordinary shelves
  const inProgress = (shelf) => settings.continueReadingMode !== 'separate' && (shelf.id === 'continue-listening' || shelf.id === 'continue-reading')
  const list = shelves.filter((shelf) => !inProgress(shelf) && visible(shelf))

  // Shelves you never ordered, or that aren't on the list, keep their place after the others
  const order = Array.isArray(settings.homeOrder) ? settings.homeOrder : []
  if (!order.length) return list
  const place = (shelf) => {
    const i = order.indexOf(keyOf(shelf))
    return i === -1 ? Infinity : i
  }
  return list
    .map((shelf, i) => ({ shelf, i, place: place(shelf) }))
    .sort((a, b) => (a.place === b.place ? a.i - b.i : a.place - b.place))
    .map(({ shelf }) => shelf)
}
