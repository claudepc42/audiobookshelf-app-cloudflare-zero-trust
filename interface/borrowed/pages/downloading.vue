<script>
import Official from '@/pages/downloading.vue'
import { borrow } from '@/interface/loader/borrow'

const partsOf = ({ downloadItemParts }) => downloadItemParts || []
// What the phone says it waits for
const WAITS = { CONNECTION: 'connection', CLOUDFLARE_LOGIN: 'login' }
/* How much of it is here, counted like the app does (updateDownloadItemPart in the store). Its own number starts at 0 whenever the app is
   opened, and stays there until something comes in: a download that waits would say 0% */
function percentOf(item) {
  const sum = (of) => partsOf(item).reduce((all, part) => all + (Number(of(part)) || 0), 0)
  const size = sum(({ completed, bytesDownloaded, fileSize }) => (completed ? bytesDownloaded : fileSize))
  return size ? Math.min(100, Math.round((sum(({ bytesDownloaded }) => bytesDownloaded) / size) * 100)) : 0
}

export default borrow(Official, {
  part: 'downloading-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['downloadItems'],
  facts: {
    items: (vm) => vm.downloadItems.map((item) => ({ id: item.id, title: item.itemTitle || '', percent: percentOf(item), files: partsOf(item).length, done: partsOf(item).filter(({ completed }) => completed).length })),
    files: (vm) =>
      vm.downloadItems.flatMap((item) =>
        partsOf(item).map(({ id, filename, fileSize, progress, completed, failed }) => ({
          id: `${item.id}-${id}`,
          of: item.id,
          name: filename || '',
          size: fileSize || 0,
          percent: completed ? 100 : Math.round(progress || 0),
          done: !!completed,
          failed: !!failed
        }))
      ),
    waitingFor: (vm) => (vm.downloadItems.length && WAITS[vm.$store.state.globals.itemDownloadsWaitingFor]) || null
  }
})
</script>
