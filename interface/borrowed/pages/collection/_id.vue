<script>
import Official from '@/pages/collection/_id.vue'
import BookTableRow from '@/interface/borrowed/tables/collection/BookTableRow.vue'
import { iconOf } from '@/interface/engine/collections'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'collection',
  holder: { class: 'theme-screen' },
  uses: ['collection', 'collectionName', 'description', 'bookItems', 'showPlayButton', 'playerIsPlaying', 'playerIsStartingForThisMedia', 'processingRemove', 'playClick'],
  entries: (vm) => vm.bookItems.map((book) => ({ id: book.id, card: BookTableRow, props: { book } })),
  facts: {
    name: (vm) => vm.collectionName,
    description: (vm) => vm.description,
    covers: (vm) => vm.bookItems.slice(0, 10).map(coverOf),
    icon: (vm) => iconOf(vm.collection).icon,
    color: (vm) => iconOf(vm.collection).color,
    seconds: (vm) => vm.bookItems.reduce((sum, book) => sum + (book.media?.duration || 0), 0),
    entries: (vm) => vm.entries,
    canPlay: (vm) => vm.showPlayButton > 0,
    playing: (vm) => vm.playerIsPlaying,
    starting: (vm) => vm.playerIsStartingForThisMedia,
    busy: (vm) => vm.processingRemove
  },
  act: (vm) => ({
    play: () => vm.playClick(),
    open: (id) => vm.$router.push(`/item/${id}`),
    playOne: (id) => vm.cardOf(id)?.playClick()
  })
})
</script>
