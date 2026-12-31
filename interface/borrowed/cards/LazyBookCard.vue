<script>
import Official from '@/components/cards/LazyBookCard.vue'
import { bookFacts } from '@/interface/borrowed/shared/book-facts'
import { fetchRatings, ratingsOn } from '@/interface/engine/ratings'
import { borrow } from '@/interface/loader/borrow'
import { featuresOn } from '@/interface/loader/themes'

export default borrow(Official, {
  part: 'book-card',
  tile: { id: (vm) => `book-card-${vm.index}`, text: (vm) => vm.isAltViewEnabled },
  uses: ['index', 'width', 'height', 'isAltViewEnabled', 'seriesSequence', 'showSequence', 'showHasLocalDownload', 'recentEpisode', 'streamIsPlaying', 'playerIsStartingForThisMedia', 'ratedAs', 'clickCard', 'playEpisode'],
  logic: {
    mounted() {
      // Cards in a long list are made without a parent, dozens at a time. The shelves on Home are enough to ask
      if (this.$parent && featuresOn() && ratingsOn(this.ratedAs.library, true)) fetchRatings()
    }
  },
  facts: {
    ...bookFacts,
    number: (vm) => (vm.showSequence && vm.seriesSequence) || '',
    downloaded: (vm) => vm.showHasLocalDownload,
    canPlay: (vm) => !!vm.recentEpisode,
    playing: (vm) => !!vm.recentEpisode && vm.streamIsPlaying,
    starting: (vm) => !!vm.recentEpisode && vm.playerIsStartingForThisMedia
  },
  act: (vm) => ({
    open: () => vm.clickCard(),
    play: () => vm.playEpisode()
  })
})
</script>
