<script>
import Official from '@/components/modals/ItemDetailsModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'details',
  layer: true,
  uses: ['show', '_libraryItem', 'mediaMetadata', 'size'],
  facts: {
    title: (vm) => vm.mediaMetadata.title || '',
    size: (vm) => vm.size || 0,
    id: (vm) => vm._libraryItem.id || ''
  }
})
</script>
