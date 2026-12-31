<script>
import Official from '@/components/modals/FullscreenCover.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'big-cover',
  layer: true,
  uses: ['show', 'libraryItem'],
  facts: {
    cover: (vm) => coverOf(vm.libraryItem),
    title: (vm) => vm.libraryItem?.media?.metadata?.title || ''
  }
})
</script>
