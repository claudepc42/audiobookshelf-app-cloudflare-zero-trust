<script>
import Official from '@/pages/localMedia/folders/index.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'local-folders-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['localFolders', 'newFolderMediaType', 'isIos', 'isAndroid10OrBelow', 'overrideFolderRestriction', 'selectFolder', 'showLocalFolderMoreInfo'],
  logic: {
    data: () => ({ inside: {} }),
    created() {
      // The app's own page doesn't say how much is in each of them, so it is only counted for a theme
      this.$watch(
        () => (this.piece ? this.localFolders : []),
        (folders) =>
          folders.forEach(async ({ id }) => {
            const items = await this.$db.getLocalLibraryItemsInFolder(id).catch(() => null)
            if (items) this.$set(this.inside, id, items.length)
          }),
        { immediate: true }
      )
    }
  },
  facts: {
    folders: (vm) => vm.localFolders.map(({ id, name, mediaType }) => ({ id, name: name || '', kind: mediaType || 'book', ownStorage: String(id).startsWith('internal-'), items: vm.inside[id] ?? null })),
    canAdd: (vm) => !vm.isIos,
    restricted: (vm) => vm.isAndroid10OrBelow && !vm.overrideFolderRestriction
  },
  act: (vm) => ({
    open: (id) => vm.$router.push(`/localMedia/folders/${id}`),
    explain: () => vm.showLocalFolderMoreInfo(),
    add(kind) {
      vm.newFolderMediaType = kind
      vm.selectFolder()
    },
    insist: () => (vm.overrideFolderRestriction = true)
  })
})
</script>
