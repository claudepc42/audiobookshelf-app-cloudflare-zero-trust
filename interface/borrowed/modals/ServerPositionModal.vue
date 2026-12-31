<script>
import Official from '@/components/modals/ServerPositionModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'which-position',
  layer: true,
  uses: ['show', 'startTime', 'serverTime', 'serverUpdatedAt'],
  facts: {
    here: (vm) => vm.startTime,
    server: (vm) => vm.serverTime,
    serverSince: (vm) => vm.serverUpdatedAt || null
  },
  act: (vm) => ({
    useServer: () => vm.$emit('use-server'),
    keepMine: () => vm.$emit('keep-mine')
  })
})
</script>
