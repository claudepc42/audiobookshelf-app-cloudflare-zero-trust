import { app } from './app'

// What NanoHive adds to the app's tabs and menu, and takes out of them when you have hidden it
const HIDDEN_BY = {
  'bookshelf-series': 'hideRailSeries',
  'bookshelf-collections': 'hideRailCollections',
  'bookshelf-authors': 'hideRailAuthors',
  'bookshelf-narrators': 'hideRailNarrators',
  '/stats': 'hideRailStats'
}
const visible = (key) => !app.store.state.nhSettings[HIDDEN_BY[key]]

export function arrangeTabs(tabs, podcasts) {
  const all = [...tabs]
  const narrators = { to: '/bookshelf/narrators', routeName: 'bookshelf-narrators', iconPack: 'material-symbols', icon: 'mic', iconClass: 'text-xl', text: app.text('ButtonNarrators') }
  if (!podcasts) all.splice(all.findIndex((tab) => tab.routeName === 'bookshelf-authors') + 1, 0, narrators)
  return all.filter((tab) => visible(tab.routeName))
}

export function arrangeMenu(entries) {
  const all = entries.filter((entry) => visible(entry.to))
  all.splice(all.findIndex((entry) => entry.to === '/settings') + 1, 0, { icon: 'tune', text: app.text('ButtonNhCustomizations'), to: '/settings-nanohive' })
  return all
}

// The logo in the top bar: the server's if you want that, your own, or none (then the theme has its own)
export function logo() {
  const { nhSettings, nhServerConfig } = app.store.state
  const servers = nhSettings.useServerLogo && app.store.getters.nhServerFeaturesOn && nhServerConfig?.logoUrl
  return servers || nhSettings.logoUrl || ''
}
