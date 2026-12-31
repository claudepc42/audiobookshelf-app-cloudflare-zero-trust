<script>
import Official from '@/components/tables/podcast/LatestEpisodeRow.vue'
import { episodeFacts } from '@/interface/borrowed/shared/episode-facts'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'episode-row',
  uses: ['podcast', 'libraryItemId', 'downloadItem', 'pendingDownload', 'goToEpisodePage', 'playClick', 'toggleFinished', 'addToPlaylist', 'downloadClick'],
  facts: {
    ...episodeFacts,
    podcast: (vm) => vm.podcast.metadata?.title || '',
    cover: (vm) => vm.$store.getters['globals/getLibraryItemCoverSrcById'](vm.libraryItemId),
    file: () => '',
    downloading: (vm) => !!vm.downloadItem || vm.pendingDownload
  },
  act: (vm) => ({
    open: () => vm.goToEpisodePage(),
    openPodcast: () => vm.$router.push(`/item/${vm.libraryItemId}`),
    play: () => vm.playClick(),
    toggleFinished: () => vm.toggleFinished(),
    addToPlaylist: () => vm.addToPlaylist(),
    download: () => vm.downloadClick()
  })
})
</script>
