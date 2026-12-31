<script>
import Official from '@/components/modals/Modal.vue'
import { borrow } from '@/interface/loader/borrow'

// The frame around every pop-up that isn't a part of its own
export default borrow(Official, {
  part: 'popup',
  layer: true,
  frame: true,
  uses: ['show', 'processing', 'el', 'content'],
  facts: { busy: (vm) => vm.processing, full: () => false },
  standIns: { wrapper: '<div></div>', content: '<div></div>' },
  // The same the official pop-up does once, when it is made
  back(vm) {
    vm.el = vm.$refs.wrapper
    vm.content = vm.$refs.content
    vm.content.style.transform = 'scale(0)'
    vm.content.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
    vm.el.style.opacity = 1
    vm.el.remove()
  }
})
</script>
