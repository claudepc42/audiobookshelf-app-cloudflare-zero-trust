<script>
import Official from '@/components/tables/ChaptersTable.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'book-chapters',
  carries: ['expanded'],
  uses: ['expanded', 'chapters', 'goToTimestamp'],
  facts: {
    chapters: (vm) => vm.chapters.map(({ id, title, start, end }) => ({ id, title: title || '', start, seconds: Math.max(0, end - start) }))
  },
  act: (vm) => ({
    play(id) {
      const chapter = vm.chapters.find((one) => one.id === id)
      if (chapter) vm.goToTimestamp(chapter.start)
    }
  })
})
</script>
