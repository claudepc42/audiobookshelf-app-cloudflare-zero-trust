<script>
import Official from '@/components/cards/LazyListBookCard.vue'
import { bookFacts } from '@/interface/borrowed/shared/book-facts'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'book-row',
  tile: { id: (vm) => `book-card-${vm.index}`, text: () => true },
  uses: ['index', 'width', 'height', 'seriesSequence', 'localLibraryItem', 'isLocal', 'showPlayButton', 'playerIsPlaying', 'playerIsStartingForThisMedia', 'clickCard', 'play'],
  facts: {
    ...bookFacts,
    number: (vm) => vm.seriesSequence || '',
    downloaded: (vm) => !!vm.localLibraryItem || vm.isLocal,
    canPlay: (vm) => !!vm.showPlayButton,
    playing: (vm) => !!vm.playerIsPlaying,
    starting: (vm) => vm.playerIsStartingForThisMedia
  },
  act: (vm) => ({
    open: () => vm.clickCard(),
    play: () => vm.play()
  })
})
</script>
