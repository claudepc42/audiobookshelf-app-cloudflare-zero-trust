import Vue from 'vue'
import { app } from './app'

/* The options of a book, for wherever it is shown: its history, finished or not, playlists, files, more info and so on. It is the menu
   of the book's own page, and does everything by itself; a theme draws it as "Pick one" (`choose`). For a podcast it is about one of
   its episodes. Gives back a function that puts it away */
export async function openBookMenu(id, episodeId = null) {
  const [{ default: Menu }, libraryItem, local] = await Promise.all([
    import('@/components/modals/ItemMoreMenuModal.vue'),
    app.server.get(`/api/items/${id}?expanded=1&include=rssfeed`).catch((error) => console.error('Failed', error)),
    app.db.getLocalLibraryItemByLId(id)
  ])
  if (!libraryItem) {
    app.say('error', 'Failed to get library item from server')
    return () => {}
  }
  if (local) libraryItem.localLibraryItem = local
  const episode = (episodeId && libraryItem.media.episodes?.find((one) => one.id === episodeId)) || undefined
  if (episode) episode.localEpisode = local?.media.episodes?.find((one) => one.serverEpisodeId === episodeId)
  const menu = new Vue({
    parent: app.root,
    data: { open: false },
    mounted() {
      this.open = true
    },
    render(h) {
      return h(Menu, { props: { value: this.open, libraryItem, episode, rssFeed: libraryItem.rssFeed || null }, on: { input: (open) => (this.open = open) } })
    }
  }).$mount()
  return () => menu.$destroy()
}
