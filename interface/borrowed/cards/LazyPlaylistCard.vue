<script>
import Official from '@/components/cards/LazyPlaylistCard.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'playlist-card',
  tile: { id: (vm) => `playlist-card-${vm.index}`, text: () => true },
  uses: ['index', 'playlist', 'title', 'items', 'store', 'width', 'height', 'clickCard'],
  facts: {
    id: (vm) => vm.playlist?.id || '',
    name: (vm) => vm.title,
    entries: (vm) => vm.items.length,
    covers: (vm) => vm.items.slice(0, 10).map((item) => vm.store.getters['globals/getLibraryItemCoverSrc'](item.libraryItem) || '')
  },
  act: (vm) => ({ open: () => vm.clickCard() })
})
</script>
