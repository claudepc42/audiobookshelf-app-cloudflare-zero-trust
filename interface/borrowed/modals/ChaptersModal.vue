<script>
import Official from '@/components/modals/ChaptersModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'chapters',
  layer: true,
  uses: ['show', 'chapters', 'currentChapterId', '_playbackRate', 'clickedOption'],
  facts: {
    chapters: (vm) => vm.chapters.map(({ id, title, start, end }) => ({ id, title: title || '', start, seconds: Math.max(0, end - start), here: id === vm.currentChapterId })),
    speed: (vm) => vm._playbackRate
  },
  act: (vm) => ({ go: (id) => vm.clickedOption(vm.chapters.find((chapter) => chapter.id === id)) })
})
</script>
