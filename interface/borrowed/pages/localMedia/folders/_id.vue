<script>
import Official from '@/pages/localMedia/folders/_id.vue'
import { itemFacts, says } from '@/interface/borrowed/shared/on-phone'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'local-folder-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['localLibraryItems', 'folderName', 'mediaType', 'isInternalStorage', 'removeFolder', 'init'],
  logic: says(Official),
  facts: {
    loading: (vm) => !vm.asked,
    name: (vm) => vm.folderName || '',
    kind: (vm) => vm.mediaType || '',
    ownStorage: (vm) => !!vm.isInternalStorage,
    items: (vm) => vm.localLibraryItems.map(itemFacts)
  },
  act: (vm) => ({
    open: (id) => vm.$router.push(`/localMedia/item/${id}`),
    remove: () => vm.removeFolder()
  })
})
</script>
