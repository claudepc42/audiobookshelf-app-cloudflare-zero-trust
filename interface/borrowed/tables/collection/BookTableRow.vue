<script>
import Official from '@/components/tables/collection/BookTableRow.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

const progress = (vm) => vm.$store.getters['user/getUserMediaProgress'](vm.libraryItemId)

export default borrow(Official, {
  part: 'entry-row',
  uses: ['book', 'libraryItemId', 'localLibraryItem', 'media', 'bookTitle', 'bookAuthor', 'showPlayBtn', 'streamIsPlaying', 'playClick'],
  facts: {
    id: (vm) => vm.libraryItemId,
    kind: () => 'book',
    title: (vm) => vm.bookTitle,
    author: (vm) => vm.bookAuthor,
    cover: (vm) => coverOf(vm.book),
    seconds: (vm) => vm.media.duration || 0,
    percent: (vm) => Math.round((progress(vm)?.progress || 0) * 100),
    finished: (vm) => !!progress(vm)?.isFinished,
    downloaded: (vm) => !!vm.localLibraryItem,
    canPlay: (vm) => !!vm.showPlayBtn,
    playing: (vm) => vm.streamIsPlaying,
    starting: (vm) => vm.$store.state.playerStartingPlaybackMediaId === vm.libraryItemId,
    hasMenu: () => false
  },
  act: (vm) => ({
    open: () => vm.$router.push(`/item/${vm.libraryItemId}`),
    play: () => vm.playClick()
  })
})
</script>
