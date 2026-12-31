<script>
import Official from '@/components/tables/podcast/EpisodeRow.vue'
import { episodeFacts } from '@/interface/borrowed/shared/episode-facts'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'episode-row',
  uses: ['episode', 'downloadItem', 'startingDownload', 'goToEpisodePage', 'playClick', 'toggleFinished', 'addToPlaylist', 'downloadClick'],
  facts: {
    ...episodeFacts,
    podcast: () => '',
    cover: () => '',
    file: (vm) => vm.episode.audioFile?.metadata?.filename || '',
    downloading: (vm) => !!vm.downloadItem || vm.startingDownload
  },
  act: (vm) => ({
    open: () => vm.goToEpisodePage(),
    play: () => vm.playClick(),
    toggleFinished: () => vm.toggleFinished(),
    addToPlaylist: () => vm.addToPlaylist(),
    download: () => vm.downloadClick()
  })
})
</script>
