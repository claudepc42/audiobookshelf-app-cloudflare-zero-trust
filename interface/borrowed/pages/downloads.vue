<script>
import Official from '@/pages/downloads.vue'
import { itemFacts, says, sizeOf } from '@/interface/borrowed/shared/on-phone'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'downloads-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['localLibraryItems', 'init'],
  logic: says(Official),
  facts: {
    loading: (vm) => !vm.asked,
    items: (vm) => vm.localLibraryItems.map(itemFacts),
    size: (vm) => vm.localLibraryItems.reduce((sum, item) => sum + sizeOf(item), 0)
  },
  act: (vm) => ({ open: (id) => vm.$router.push(`/localMedia/item/${id}`) })
})
</script>
