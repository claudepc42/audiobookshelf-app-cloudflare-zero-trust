<script>
import Official from '@/components/modals/SessionHistoryModal.vue'
import { eventFacts, listed } from '@/interface/borrowed/shared/history-events'
import { borrow } from '@/interface/loader/borrow'

const all = (vm) => listed(vm.groupedEvents)

export default borrow(Official, {
  part: 'history',
  layer: true,
  uses: ['show', 'groupedEvents', 'clickEvent'],
  facts: { events: (vm) => all(vm).map(eventFacts) },
  act: (vm) => ({ go: (id) => vm.clickEvent(all(vm).find((one) => one.id === id).event) })
})
</script>
