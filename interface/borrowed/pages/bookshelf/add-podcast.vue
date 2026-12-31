<script>
import Official from '@/pages/bookshelf/add-podcast.vue'
import NewPodcastForm from '@/interface/borrowed/forms/NewPodcastForm.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'add-podcast-page',
  screen: true,
  uses: ['searchInput', 'termSearched', 'processing', 'results', 'selectedPodcastFeed', 'selectedPodcast', 'showSelectedFeed', 'socketConnected', 'submit', 'selectPodcast', 'clearSelected'],
  facts: {
    text: (vm) => vm.searchInput,
    searched: (vm) => vm.termSearched || '',
    online: (vm) => !!vm.socketConnected,
    busy: (vm) => vm.processing,
    hits: (vm) => vm.results.map(({ id, title, artistName, cover, genres, trackCount }) => ({ id, title: title || '', author: artistName || '', cover: cover || '', genres: genres || [], episodes: trackCount || 0 })),
    picked: (vm) => vm.showSelectedFeed
  },
  act: (vm) => ({
    type: (text) => (vm.searchInput = text),
    search: () => vm.submit(),
    pick: (id) => vm.selectPodcast(vm.results.find((podcast) => podcast.id === id)),
    back: () => vm.clearSelected()
  }),
  parts: {
    'podcast-form': {
      shown: (vm) => vm.showSelectedFeed,
      draw: (h, vm) => h(NewPodcastForm, { props: { podcastData: vm.selectedPodcast, podcastFeedData: vm.selectedPodcastFeed, processing: vm.processing }, on: { 'update:processing': (busy) => (vm.processing = busy) } })
    }
  }
})
</script>
