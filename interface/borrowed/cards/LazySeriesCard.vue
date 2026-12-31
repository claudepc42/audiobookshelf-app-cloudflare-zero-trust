<script>
import Official from '@/components/cards/LazySeriesCard.vue'
import { averageOfSeries, fetchRatings, ratingsOn } from '@/interface/engine/ratings'
import { coverOfSeries, fetchExtras } from '@/interface/engine/series-extras'
import { borrow } from '@/interface/loader/borrow'
import { featuresOn } from '@/interface/loader/themes'

export default borrow(Official, {
  part: 'series-card',
  tile: { id: (vm) => `series-card-${vm.index}`, text: (vm) => vm.isAltViewEnabled || !vm.isCategorized },
  uses: ['index', 'seriesId', 'title', 'books', 'seriesBooksFinished', 'seriesPercentInProgress', 'ratedAs', 'store', 'width', 'height', 'isAltViewEnabled', 'isCategorized', 'clickCard'],
  logic: {
    mounted() {
      // Cards in a long list are made without a parent, dozens at a time. The shelves on Home are enough to ask
      if (!this.$parent || !featuresOn()) return
      if (ratingsOn(this.ratedAs.library, true)) fetchRatings()
      fetchExtras()
    }
  },
  facts: {
    id: (vm) => vm.seriesId || '',
    name: (vm) => vm.title,
    books: (vm) => vm.books.length,
    finished: (vm) => vm.seriesBooksFinished.length,
    percent: (vm) => Math.round((vm.seriesPercentInProgress || 0) * 100),
    cover: (vm) => (featuresOn() && coverOfSeries(vm.seriesId)) || '',
    covers: (vm) => vm.books.slice(0, 10).map((book) => vm.store.getters['globals/getLibraryItemCoverSrc'](book) || ''),
    rating: (vm) => (featuresOn() && ratingsOn(vm.ratedAs.library, true) ? averageOfSeries(vm.ratedAs.books) : null)
  },
  act: (vm) => ({ open: () => vm.clickCard() })
})
</script>
