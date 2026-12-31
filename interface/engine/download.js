import Vue from 'vue'
import { app } from './app'

/* Downloads a book from wherever it is shown, the way its own page does it: the question about mobile data, the folder, the
   question whether to start, the Cloudflare login. The page's own code does all of that. It is never mounted here, so nothing of
   it is drawn and none of its listeners start. */
export async function downloadBook(id) {
  const [{ default: BookPage }, libraryItem] = await Promise.all([
    import('@/pages/item/_id/index.vue'),
    app.server.get(`/api/items/${id}?expanded=1&include=rssfeed`).catch((error) => console.error('Failed', error))
  ])
  if (!libraryItem) return app.say('error', 'Failed to get library item from server')
  const page = new Vue({ extends: BookPage, parent: app.root, data: () => ({ libraryItem, libraryItemId: id }) })
  await page.downloadClick()
  // What is still open now, such as the question whether to start, goes on without it
  page.$destroy()
}

// How much of it has arrived, in percent, or null when it isn't on its way
export function arriving(id) {
  const download = app.store.getters['globals/getDownloadItem'](id)
  return download ? Math.round((download.itemProgress || 0) * 100) : null
}

// Your account may download it, and there is something to download
export function mayDownload({ mediaType, media, isMissing, isInvalid }) {
  if (mediaType === 'podcast' || !app.store.state.user.user || !app.store.getters['user/getUserCanDownload']) return false
  return !!((!isMissing && !isInvalid && media?.numTracks) || media?.ebookFormat || media?.ebookFile)
}
