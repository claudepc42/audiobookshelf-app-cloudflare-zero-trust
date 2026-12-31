<script>
import Official from '@/components/modals/FilterModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'filter',
  layer: true,
  uses: ['show', 'selected', 'items', 'sublist', 'sublistItems', 'selectedItemSublist', 'clickedOption', 'clickedSublistOption', 'clearSelected'],
  facts: {
    kinds: (vm) => vm.items.map(({ value, text, sublist }) => ({ id: value, name: text, more: !!sublist, chosen: value === (vm.selectedItemSublist || vm.selected) })),
    kind: (vm) => vm.sublist || null,
    choices: (vm) => (vm.sublist ? vm.sublistItems.map(({ value, text }) => ({ id: value, name: text, chosen: `${vm.sublist}.${value}` === vm.selected })) : []),
    filtered: (vm) => vm.selected !== 'all'
  },
  act: (vm) => ({
    pickKind: (id) => vm.clickedOption({ ...vm.items.find((item) => item.value === id) }),
    pick: (id) => vm.clickedSublistOption(id),
    allKinds: () => (vm.sublist = null),
    clear: () => vm.clearSelected()
  })
})
</script>
