<script>
import Official from '@/pages/localMedia/item/_id.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

const file = (vm, id) => vm.localFiles.find((one) => one.id === id)
// The page keeps a copy of the tracks, in the order you are putting them in
const tracks = (vm) => (vm.isPodcast ? [] : vm.audioTracksCopy)
const episodes = (vm) => (vm.isPodcast ? vm.episodes : [])
const track = (vm, id) => vm.audioTracks.find(({ localFileId }) => localFileId === id)
const episode = (vm, id) => vm.episodes.find((one) => one.id === id)
// What its menu does is about the one it was opened for
function pick(vm, { audioTrack = null, episode: one = null }) {
  vm.selectedAudioTrack = audioTrack
  vm.selectedEpisode = one
}

export default borrow(Official, {
  part: 'local-item-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['localLibraryItem', 'failed', 'mediaMetadata', 'mediaType', 'isPodcast', 'isIos', 'folderName', 'libraryItemId', 'liServerAddress', 'audioTracks', 'audioTracksCopy', 'episodes', 'localFiles', 'ebookFile', 'localFileForEbook', 'otherFiles', 'totalLibraryItemSize', 'orderChanged', 'selectedAudioTrack', 'selectedEpisode', 'play', 'deleteItem', 'draggableUpdate', 'deleteTrack', 'saveTrackOrder', 'playEpisode', 'deleteEpisode', 'getCapImageSrc'],
  facts: {
    loading: (vm) => !vm.localLibraryItem && !vm.failed,
    failed: (vm) => vm.failed,
    title: (vm) => vm.mediaMetadata.title || '',
    author: (vm) => vm.mediaMetadata.authorName || vm.mediaMetadata.author || '',
    cover: (vm) => (vm.localLibraryItem ? coverOf(vm.localLibraryItem) : ''),
    kind: (vm) => vm.mediaType || 'book',
    folder: (vm) => vm.folderName || '',
    server: (vm) => (vm.libraryItemId && vm.liServerAddress) || '',
    canPlay: (vm) => !vm.isPodcast && vm.audioTracks.length > 0,
    canChange: (vm) => !vm.isIos,
    tracks: (vm) => tracks(vm).map(({ localFileId, index, title, mimeType, duration }) => ({ id: localFileId, number: index, name: title || '', type: mimeType || '', seconds: duration || 0, size: file(vm, localFileId)?.size || 0 })),
    episodes: (vm) => episodes(vm).map(({ id, index, title, size, audioTrack }) => ({ id, number: index || 0, name: title || '', type: audioTrack?.mimeType || '', seconds: audioTrack?.duration || 0, size: size || 0 })),
    ebook: (vm) => (vm.localFileForEbook ? { name: vm.localFileForEbook.filename || '', format: vm.ebookFile.ebookFormat || '', type: vm.localFileForEbook.mimeType || '', size: vm.localFileForEbook.size || 0 } : null),
    others: (vm) => (vm.localLibraryItem ? vm.otherFiles : []).map(({ id, filename, mimeType, size, contentUrl }) => ({ id, name: filename || '', type: mimeType || '', size: size || 0, picture: (mimeType || '').startsWith('image') ? vm.getCapImageSrc(contentUrl) : '' })),
    size: (vm) => vm.totalLibraryItemSize,
    moved: (vm) => vm.orderChanged
  },
  act: (vm) => ({
    play: () => vm.play(),
    remove: () => vm.deleteItem(),
    moveTrack(id, place) {
      const one = vm.audioTracksCopy.find(({ localFileId }) => localFileId === id)
      const others = tracks(vm).filter((other) => other !== one)
      if (!one || !Number(place)) return
      others.splice(Math.min(others.length, Math.max(0, Math.round(place) - 1)), 0, one)
      vm.audioTracksCopy = others
      vm.draggableUpdate()
    },
    removeTrack(id) {
      pick(vm, { audioTrack: track(vm, id) })
      vm.deleteTrack()
    },
    saveOrder: () => vm.saveTrackOrder(),
    playEpisode(id) {
      pick(vm, { episode: episode(vm, id) })
      vm.playEpisode()
    },
    removeEpisode(id) {
      pick(vm, { episode: episode(vm, id) })
      vm.deleteEpisode()
    }
  })
})
</script>
