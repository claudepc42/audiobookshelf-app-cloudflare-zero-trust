<script>
import Official from '@/pages/media/_id/history.vue'
import { eventFacts, listed } from '@/interface/borrowed/shared/history-events'
import { borrow } from '@/interface/loader/borrow'

const all = (vm) => listed(Object.entries(vm.groupedMediaEvents).map(([name, events]) => ({ name, events })))

export default borrow(Official, {
  part: 'history-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['displayTitle', 'groupedMediaEvents', 'clickPlaybackTime'],
  facts: {
    title: (vm) => vm.displayTitle || '',
    events: (vm) => all(vm).map(eventFacts)
  },
  act: (vm) => ({ go: (id) => vm.clickPlaybackTime(all(vm).find((one) => one.id === id).event.currentTime) })
})
</script>
