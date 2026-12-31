<script>
import Official from '@/components/modals/SelectLocalFolderModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'pick-folder',
  layer: true,
  uses: ['show', 'mediaType', 'localFolders', 'clickedOption'],
  facts: {
    kind: (vm) => vm.mediaType || 'book',
    folders: (vm) => vm.localFolders.map(({ id, name }) => ({ id, name: name || '', ownStorage: String(id).startsWith('internal-') }))
  },
  act: (vm) => ({ pick: (id) => vm.clickedOption(vm.localFolders.find((folder) => folder.id === id)) })
})
</script>
