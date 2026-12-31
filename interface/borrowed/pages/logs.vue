<script>
import Official from '@/pages/logs.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'logs-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['logs', 'isLoading', 'isCopied', 'maskServerAddress', 'copyToClipboard', 'shareLogs', 'dialogAction'],
  // The page scrolls to the newest line by itself
  standIns: { logContainer: '<div></div>' },
  facts: {
    lines: (vm) => vm.logs.map(({ id, level, timestamp, tag, message, maskedMessage }) => ({ id, level: level || 'info', when: timestamp, tag: tag || '', text: (vm.maskServerAddress ? maskedMessage : message) || '' })),
    loading: (vm) => vm.isLoading,
    masked: (vm) => vm.maskServerAddress,
    copied: (vm) => vm.isCopied
  },
  act: (vm) => ({
    copy: () => vm.copyToClipboard(),
    share: () => vm.shareLogs(),
    mask: () => vm.dialogAction('toggle-mask-server-address'),
    clear: () => vm.dialogAction('clear-logs')
  })
})
</script>
