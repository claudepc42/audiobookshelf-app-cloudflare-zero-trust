<script>
import Official from '@/components/modals/Dialog.vue'
import { borrow } from '@/interface/loader/borrow'

// The menu of a book or an episode doesn't say whose it is. Whatever opened it knows
const about = ({ $parent: by }) => by?.episode?.title || by?.libraryItem?.media?.metadata?.title || ''

export default borrow(Official, {
  part: 'choose',
  layer: true,
  uses: ['show', 'title', 'itemsToShow', 'selected', 'clickedOption'],
  facts: {
    title: (vm) => vm.title || '',
    about,
    options: (vm) => vm.itemsToShow.map(({ value, text, icon }) => ({ id: value, name: String(text), icon: icon || '', chosen: value === vm.selected }))
  },
  act: (vm) => ({ pick: (id) => vm.clickedOption(id) })
})
</script>
