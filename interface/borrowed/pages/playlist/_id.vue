<script>
import Official from '@/pages/playlist/_id.vue'
import ItemTableRow, { idOf } from '@/interface/borrowed/tables/playlist/ItemTableRow.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'playlist',
  holder: { class: 'theme-screen' },
  popups: true,
  uses: ['playlistItems', 'playlistName', 'description', 'showPlayButton', 'playerIsPlaying', 'playerIsStartingForThisMedia', 'processing', 'showMore', 'playClick'],
  entries: (vm) => vm.playlistItems.map((item) => ({ id: idOf(item), card: ItemTableRow, props: { item }, on: { showMore: vm.showMore } })),
  facts: {
    name: (vm) => vm.playlistName,
    description: (vm) => vm.description,
    covers: (vm) => vm.playlistItems.slice(0, 10).map((item) => coverOf(item.libraryItem)),
    seconds: (vm) => vm.playlistItems.reduce((sum, { episode, libraryItem }) => sum + ((episode || libraryItem?.media)?.duration || 0), 0),
    entries: (vm) => vm.entries,
    canPlay: (vm) => vm.showPlayButton > 0,
    playing: (vm) => vm.playerIsPlaying,
    starting: (vm) => vm.playerIsStartingForThisMedia,
    busy: (vm) => vm.processing
  },
  act: (vm) => ({
    play: () => vm.playClick(),
    open: (id) => vm.$router.push(vm.cardOf(id).itemUrl),
    playOne: (id) => vm.cardOf(id)?.playClick(),
    more: (id) => vm.cardOf(id)?.showMore()
  })
})
</script>
