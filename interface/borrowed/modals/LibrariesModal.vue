<script>
import Official from '@/components/modals/LibrariesModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'libraries',
  layer: true,
  uses: ['show', 'libraries', 'currentLibraryId', 'clickedOption'],
  facts: {
    libraries: (vm) => vm.libraries.map(({ id, name, icon, mediaType }) => ({ id, name, icon: icon || '', podcasts: mediaType === 'podcast', chosen: id === vm.currentLibraryId }))
  },
  act: (vm) => ({ pick: (id) => vm.clickedOption(vm.libraries.find((library) => library.id === id)) })
})
</script>
