<script>
import Official from '@/components/tables/playlist/ItemTableRow.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

// On the server, what is on a playlist has no id of its own. Nothing is on it twice
export const idOf = ({ libraryItem, episode }) => episode?.id || libraryItem?.id || ''

export default borrow(Official, {
  part: 'entry-row',
  uses: ['item', 'itemUrl', 'libraryItem', 'localLibraryItem', 'episode', 'media', 'itemTitle', 'authorName', 'progressPercent', 'userIsFinished', 'showPlayBtn', 'streamIsPlaying', 'playerIsStartingForThisMedia', 'playClick', 'showMore'],
  facts: {
    id: (vm) => idOf(vm.item),
    kind: (vm) => (vm.episode ? 'episode' : 'book'),
    title: (vm) => vm.itemTitle || '',
    author: (vm) => vm.authorName || '',
    cover: (vm) => coverOf(vm.libraryItem),
    seconds: (vm) => (vm.episode || vm.media).duration || 0,
    percent: (vm) => Math.round(vm.progressPercent * 100),
    finished: (vm) => vm.userIsFinished,
    downloaded: (vm) => !!vm.localLibraryItem,
    canPlay: (vm) => !!vm.showPlayBtn,
    playing: (vm) => vm.streamIsPlaying,
    starting: (vm) => vm.playerIsStartingForThisMedia,
    hasMenu: () => true
  },
  act: (vm) => ({
    open: () => vm.$router.push(vm.itemUrl),
    play: () => vm.playClick(),
    more: () => vm.showMore()
  })
})
</script>
