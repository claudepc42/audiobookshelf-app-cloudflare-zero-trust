<script>
import Official from '@/pages/item/_id/_episode/index.vue'
import { coverOf } from '@/interface/engine/covers'
import { takenApart } from '@/interface/engine/text'
import { borrow } from '@/interface/loader/borrow'

const text = (vm) => takenApart(vm.description)

export default borrow(Official, {
  part: 'episode-page',
  screen: true,
  popups: true,
  holder: { class: 'theme-screen' },
  uses: ['libraryItem', 'libraryItemId', 'podcast', 'title', 'publishedAt', 'episodeNumber', 'season', 'episodeType', 'episode', 'progressPercent', 'userIsFinished', 'userTimeRemaining', 'userProgressFinishedAt', 'playerIsPlaying', 'playerIsStartingForThisMedia', 'processing', 'resettingProgress', 'localEpisodeId', 'showDownload', 'downloadItem', 'startingDownload', 'description', 'showMoreMenu', 'playClick', 'downloadClick', 'clickPlaybackTime'],
  facts: {
    title: (vm) => vm.title,
    podcast: (vm) => vm.podcast.metadata.title || '',
    cover: (vm) => coverOf(vm.libraryItem),
    published: (vm) => vm.publishedAt || null,
    number: (vm) => String(vm.episodeNumber || ''),
    season: (vm) => String(vm.season || ''),
    type: (vm) => vm.episodeType || '',
    seconds: (vm) => vm.episode.duration || 0,
    percent: (vm) => Math.round(vm.progressPercent * 100),
    secondsLeft: (vm) => (vm.progressPercent && !vm.userIsFinished ? Math.max(0, vm.userTimeRemaining) : null),
    finished: (vm) => vm.userIsFinished,
    finishedOn: (vm) => (vm.userIsFinished && vm.userProgressFinishedAt) || null,
    playing: (vm) => !!vm.playerIsPlaying,
    starting: (vm) => vm.playerIsStartingForThisMedia,
    busy: (vm) => vm.processing || vm.resettingProgress,
    onPhone: (vm) => !!vm.localEpisodeId,
    canDownload: (vm) => !!vm.showDownload,
    downloading: (vm) => !!vm.downloadItem || vm.startingDownload,
    downloaded: (vm) => (vm.downloadItem ? Math.round((vm.downloadItem.itemProgress || 0) * 100) : null),
    text
  },
  act: (vm) => ({
    play: () => vm.playClick(),
    download: () => vm.downloadClick(),
    more: () => (vm.showMoreMenu = true),
    openPodcast: () => vm.$router.push(`/item/${vm.libraryItemId}`),
    // The page reads the second off the word you tapped on
    playFrom: (id) => vm.clickPlaybackTime({ target: { getAttribute: () => text(vm)[id].at } }),
    follow: (id) => window.open(text(vm)[id].address, '_blank')
  })
})
</script>
