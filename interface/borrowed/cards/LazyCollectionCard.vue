<script>
import Official from '@/components/cards/LazyCollectionCard.vue'
import { iconOf } from '@/interface/engine/collections'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'collection-card',
  tile: { id: (vm) => `collection-card-${vm.index}`, text: () => true },
  uses: ['index', 'collection', 'title', 'books', 'store', 'width', 'height', 'clickCard'],
  facts: {
    id: (vm) => vm.collection?.id || '',
    name: (vm) => vm.title,
    books: (vm) => vm.books.length,
    covers: (vm) => vm.books.slice(0, 10).map((book) => vm.store.getters['globals/getLibraryItemCoverSrc'](book) || ''),
    icon: (vm) => iconOf(vm.collection || {}).icon,
    color: (vm) => iconOf(vm.collection || {}).color
  },
  act: (vm) => ({ open: () => vm.clickCard() })
})
</script>
