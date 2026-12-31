<script>
import Official from '@/components/widgets/ConnectionIndicator.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'connection',
  uses: ['icon', 'shield', 'networkConnected', 'isCellular', 'isNetworkUnmetered', 'attemptingConnection', 'socketConnected', 'usingLan', 'showAlertDialog', 'showShieldDialog'],
  shown: (vm) => !!(vm.icon || vm.shield),
  facts: {
    network: (vm) => (!vm.networkConnected ? 'none' : vm.isCellular ? 'mobile' : 'wifi'),
    metered: (vm) => !vm.isNetworkUnmetered,
    connecting: (vm) => vm.attemptingConnection,
    connected: (vm) => vm.socketConnected,
    overLan: (vm) => vm.usingLan,
    cloudflare: (vm) => (vm.shield === 'bad' ? 'expired' : vm.shield)
  },
  act: (vm) => ({
    explain: () => vm.showAlertDialog(),
    explainCloudflare: () => vm.showShieldDialog()
  })
})
</script>
