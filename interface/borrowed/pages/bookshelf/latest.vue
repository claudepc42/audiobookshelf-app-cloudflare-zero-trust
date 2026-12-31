<script>
import Official from '@/pages/bookshelf/latest.vue'
import LatestEpisodeRow from '@/interface/borrowed/tables/podcast/LatestEpisodeRow.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'latest',
  uses: ['recentEpisodes', 'localEpisodeMap', 'loadRecentEpisodes', 'addEpisodeToPlaylist'],
  logic: {
    data: () => ({ asked: false }),
    methods: {
      async loadRecentEpisodes(...args) {
        await Official.methods.loadRecentEpisodes.apply(this, args)
        this.asked = true
      }
    }
  },
  entries: (vm) =>
    vm.recentEpisodes.map((episode) => ({
      id: episode.id,
      card: LatestEpisodeRow,
      props: { episode, localEpisode: vm.localEpisodeMap[episode.id], libraryItemId: episode.libraryItemId, localLibraryItemId: vm.localEpisodeMap[episode.id]?.localLibraryItemId },
      on: { addToPlaylist: vm.addEpisodeToPlaylist }
    })),
  facts: {
    entries: (vm) => vm.entries,
    loading: (vm) => !vm.asked && !vm.recentEpisodes.length
  },
  act: (vm) => ({
    open: (id) => vm.cardOf(id)?.goToEpisodePage(),
    openPodcast: (id) => vm.$router.push(`/item/${vm.cardOf(id)?.libraryItemId}`),
    play: (id) => vm.cardOf(id)?.playClick(),
    toggleFinished: (id) => vm.cardOf(id)?.toggleFinished(),
    addToPlaylist: (id) => vm.cardOf(id)?.addToPlaylist(),
    download: (id) => vm.cardOf(id)?.downloadClick()
  })
})
</script>
