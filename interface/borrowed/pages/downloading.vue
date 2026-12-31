<script>
import Official from '@/pages/downloading.vue'
import { borrow } from '@/interface/loader/borrow'

const partsOf = ({ downloadItemParts }) => downloadItemParts || []

export default borrow(Official, {
  part: 'downloading-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['downloadItems'],
  facts: {
    items: (vm) => vm.downloadItems.map((item) => ({ id: item.id, title: item.itemTitle || '', percent: Math.round((item.itemProgress || 0) * 100), files: partsOf(item).length, done: partsOf(item).filter(({ completed }) => completed).length })),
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
      )
  }
})
</script>
