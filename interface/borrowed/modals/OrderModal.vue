<script>
import Official from '@/components/modals/OrderModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'sort',
  layer: true,
  uses: ['show', 'items', 'selected', 'descending', 'clickedOption'],
  facts: {
    ways: (vm) => vm.items.map(({ value, text }) => ({ id: value, name: text, chosen: value === vm.selected })),
    descending: (vm) => !!vm.descending
  },
  act: (vm) => ({ pick: (id) => vm.clickedOption(id) })
})
</script>
