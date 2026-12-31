<script>
import Official from '@/components/app/UpdatePrompt.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'update',
  uses: ['latestTag', 'visible', 'onDismiss', 'onSilence', 'onOpenReleases'],
  shown: (vm) => vm.visible,
  facts: { version: (vm) => vm.latestTag },
  act: (vm) => ({
    show: () => vm.onOpenReleases(),
    later: () => vm.onDismiss(),
    skip: () => vm.onSilence()
  })
})
</script>
