<script>
import Official from '@/components/modals/SleepTimerModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'sleep',
  layer: true,
  uses: ['show', 'timeouts', 'currentTime', 'sleepTimerRunning', 'currentEndOfChapterTime', 'isAuto', 'clickedOption', 'clickedChapterOption', 'increaseSleepTime', 'decreaseSleepTime', 'cancelSleepTimer'],
  facts: {
    running: (vm) => vm.sleepTimerRunning,
    left: (vm) => (vm.sleepTimerRunning ? Math.max(0, vm.currentTime || 0) : null),
    automatic: (vm) => vm.isAuto,
    choices: (vm) => vm.timeouts.map((minutes) => ({ id: minutes })),
    hasChapter: (vm) => !!vm.currentEndOfChapterTime
  },
  act: (vm) => ({
    pick: (minutes) => vm.clickedOption(minutes),
    endOfChapter: () => vm.clickedChapterOption(),
    set: (minutes) => minutes >= 1 && vm.clickedOption(Math.round(minutes)),
    more: () => vm.increaseSleepTime(),
    less: () => vm.decreaseSleepTime(),
    cancel: () => vm.cancelSleepTimer()
  })
})
</script>
