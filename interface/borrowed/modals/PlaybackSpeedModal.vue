<script>
import Official from '@/components/modals/PlaybackSpeedModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'speed',
  // A speed set in small steps is saved when the pop-up closes
  layer: {
    close(vm) {
      vm.show = false
      vm.modalInput(false)
    }
  },
  uses: ['show', 'rates', 'playbackRate', 'canIncrement', 'canDecrement', 'clickedOption', 'increment', 'decrement', 'modalInput'],
  facts: {
    speed: (vm) => vm.playbackRate,
    choices: (vm) => vm.rates.map((rate) => ({ id: rate, chosen: rate === vm.playbackRate })),
    canFaster: (vm) => vm.canIncrement,
    canSlower: (vm) => vm.canDecrement
  },
  act: (vm) => ({
    pick: (id) => vm.clickedOption(id),
    faster: () => vm.increment(),
    slower: () => vm.decrement()
  })
})
</script>
