<script>
import Official from '@/components/modals/playlists/AddCreateModal.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'add-to-playlist',
  layer: true,
  uses: ['show', 'loading', 'processing', 'selectedPlaylistItems', 'sortedPlaylists', 'showPlaylistNameInput', 'newPlaylistName', 'clickPlaylist', 'createPlaylist', 'submitCreatePlaylist'],
  facts: {
    loading: (vm) => vm.loading,
    busy: (vm) => vm.processing,
    picked: (vm) => vm.selectedPlaylistItems.length,
    playlists: (vm) => vm.sortedPlaylists.map(({ id, name, items, isItemIncluded }) => ({ id, name: name || '', covers: (items || []).slice(0, 10).map(({ libraryItem }) => coverOf(libraryItem)), entries: (items || []).length, has: isItemIncluded })),
    naming: (vm) => vm.showPlaylistNameInput,
    draft: (vm) => vm.newPlaylistName
  },
  act: (vm) => ({
    toggle: (id) => vm.clickPlaylist(vm.sortedPlaylists.find((playlist) => playlist.id === id)),
    open(id) {
      vm.show = false
      vm.$router.push(`/playlist/${id}`)
    },
    create: () => vm.createPlaylist(),
    type: (text) => (vm.newPlaylistName = text),
    save: () => vm.submitCreatePlaylist(),
    stop: () => (vm.showPlaylistNameInput = false)
  })
})
</script>
