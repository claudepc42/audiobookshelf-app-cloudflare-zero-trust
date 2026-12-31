<script>
import Official from '@/components/widgets/DownloadProgressIndicator.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'downloading',
  uses: ['downloadItemPartsRemaining', 'progress', 'clickedIt'],
  shown: (vm) => vm.downloadItemPartsRemaining.length > 0,
  facts: {
    percent: (vm) => Math.round(vm.progress * 100),
    filesLeft: (vm) => vm.downloadItemPartsRemaining.length
  },
  act: (vm) => ({ open: () => vm.clickedIt() })
})
</script>
