import { plainText } from '@/interface/engine/text'

// What both official rows of an episode know: in the list of a podcast, and among the newest of all podcasts
export const uses = ['episode', 'title', 'subtitle', 'episodeNumber', 'season', 'episodeType', 'publishedAt', 'itemProgress', 'itemProgressPercent', 'userIsFinished', 'streamIsPlaying', 'playerIsStartingForThisMedia', 'isProcessingReadUpdate', 'isLocal', 'localEpisode', 'userCanDownload', 'downloadItem']

export const episodeFacts = {
  id: (vm) => vm.episode.id,
  title: (vm) => vm.title,
  text: (vm) => plainText(vm.subtitle).trim(),
  number: (vm) => String(vm.episodeNumber || ''),
  season: (vm) => String(vm.season || ''),
  type: (vm) => vm.episodeType || '',
  published: (vm) => vm.publishedAt || null,
  seconds: (vm) => vm.episode.duration || 0,
  secondsLeft: (vm) => (vm.itemProgressPercent && !vm.userIsFinished ? Math.max(0, vm.itemProgress.duration - vm.itemProgress.currentTime) : null),
  percent: (vm) => Math.round(vm.itemProgressPercent * 100),
  finished: (vm) => vm.userIsFinished,
  playing: (vm) => !!vm.streamIsPlaying,
  starting: (vm) => vm.playerIsStartingForThisMedia,
  saving: (vm) => vm.isProcessingReadUpdate,
  onPhone: (vm) => vm.isLocal || !!vm.localEpisode,
  canDownload: (vm) => vm.userCanDownload && !vm.isLocal && !vm.localEpisode,
  downloaded: (vm) => (vm.downloadItem ? Math.round((vm.downloadItem.itemProgress || 0) * 100) : null),
  inPlaylists: (vm) => !vm.isLocal
}
