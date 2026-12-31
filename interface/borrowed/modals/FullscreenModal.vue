<script>
import Official from '@/components/modals/FullscreenModal.vue'
import { borrow } from '@/interface/loader/borrow'

// The same frame, around the few pop-ups that take the whole screen: playlists, RSS feeds, and two in the e-book reader
export default borrow(Official, {
  part: 'popup',
  layer: true,
  frame: true,
  uses: ['show', 'processing', 'el', 'content'],
  facts: { busy: (vm) => vm.processing, full: () => true },
  standIns: { wrapper: '<div></div>', content: '<div></div>' },
  // The same the official pop-up does once, when it is made
  back(vm) {
    vm.el = vm.$refs.wrapper
    vm.content = vm.$refs.content
    vm.content.style.transform = 'translateY(100vh)'
    vm.content.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
    vm.el.remove()
  }
})
</script>
