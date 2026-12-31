import Vue from 'vue'
import { app } from '../engine/app'
import Appbar from '../borrowed/app/Appbar.vue'
import SideDrawer from '../borrowed/app/SideDrawer.vue'
import Tabs from '../borrowed/home/BookshelfNavBar.vue'
import ListTools from '../borrowed/home/BookshelfToolbar.vue'
import Connection from '../borrowed/widgets/ConnectionIndicator.vue'
import Downloading from '../borrowed/widgets/DownloadProgressIndicator.vue'

/* Official parts on another screen than their own. Each is { is: the component, props: (of) => what it needs }.

   A screen first finds out what it is about, as if you had gone there: `params` are what its address would say.

   What the start of the app doesn't need is loaded when a theme puts it somewhere. */
const long = (page) => ({ is: () => import('../borrowed/bookshelf/LazyBookshelf.vue'), props: ({ series }) => (series ? { page: 'series-books', seriesId: series } : { page }) })
const screen = (load, params = () => ({})) => ({
  is: {
    name: 'ScreenElsewhere',
    props: { of: null },
    data: () => ({ screen: null }),
    async created() {
      const Screen = (await load()).default
      const { asyncData } = Screen.extends || {}
      const route = { path: '', params: params(this.of), query: {} }
      const about = asyncData ? await asyncData({ app: window.$nuxt.context.app, store: app.store, redirect: () => null, params: route.params, query: route.query, route }) : null
      this.screen = Vue.extend(about ? { extends: Screen, data: () => about } : Screen)
    },
    render(h) {
      return this.screen ? h(this.screen) : h()
    }
  },
  props: (of) => ({ of })
})

export const officialParts = {
  'top-bar': { is: Appbar },
  connection: { is: Connection },
  downloading: { is: Downloading },
  menu: { is: SideDrawer },
  tabs: { is: Tabs },
  'list-tools': { is: ListTools },
  'book-list': long('books'),
  'series-list': long('series'),
  'collection-list': long('collections'),
  'playlist-list': long('playlists'),
  'author-list': screen(() => import('../borrowed/pages/bookshelf/authors.vue')),
  latest: screen(() => import('../borrowed/pages/bookshelf/latest.vue')),
  search: screen(() => import('../borrowed/pages/search.vue')),
  'home-page': screen(() => import('../borrowed/pages/bookshelf/index.vue')),
  'stats-page': screen(() => import('../borrowed/pages/stats.vue')),
  'account-page': screen(() => import('../borrowed/pages/account.vue')),
  'book-page': screen(() => import('../borrowed/pages/item/_id/index.vue'), ({ book }) => ({ id: book })),
  collection: screen(() => import('../borrowed/pages/collection/_id.vue'), ({ collection }) => ({ id: collection })),
  playlist: screen(() => import('../borrowed/pages/playlist/_id.vue'), ({ playlist }) => ({ id: playlist })),
  'year-review': { is: () => import('../borrowed/stats/YearInReviewBanner.vue') },
  'connect-page': screen(() => import('../borrowed/pages/connect.vue')),
  'connect-form': { is: () => import('../borrowed/connection/ServerConnectForm.vue') },
  'settings-page': screen(() => import('../borrowed/pages/settings.vue')),
  'episode-page': screen(() => import('../borrowed/pages/item/_id/_episode/index.vue'), ({ podcast, episode }) => ({ id: podcast, episode })),
  'add-podcast-page': screen(() => import('../borrowed/pages/bookshelf/add-podcast.vue')),
  'downloads-page': screen(() => import('../borrowed/pages/downloads.vue')),
  'downloading-page': screen(() => import('../borrowed/pages/downloading.vue')),
  'local-folders-page': screen(() => import('../borrowed/pages/localMedia/folders/index.vue')),
  'local-folder-page': screen(() => import('../borrowed/pages/localMedia/folders/_id.vue'), ({ folder }) => ({ id: folder })),
  'local-item-page': screen(() => import('../borrowed/pages/localMedia/item/_id.vue'), ({ item }) => ({ id: item })),
  'history-page': screen(() => import('../borrowed/pages/media/_id/history.vue'), ({ item }) => ({ id: item })),
  'logs-page': screen(() => import('../borrowed/pages/logs.vue'))
}
