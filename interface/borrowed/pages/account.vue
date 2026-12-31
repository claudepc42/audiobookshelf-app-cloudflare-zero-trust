<script>
import Official from '@/pages/account.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'account-page',
  holder: { class: 'theme-screen' },
  popups: true,
  uses: ['username', 'serverAddress', 'serverVersion', 'logout'],
  facts: {
    name: (vm) => vm.username,
    server: (vm) => vm.serverAddress || '',
    version: (vm) => vm.serverVersion || '',
    admin: (vm) => !!vm.$store.getters['user/getIsAdminOrUp']
  },
  act: (vm) => ({
    switchServer: () => vm.logout()
  })
})
</script>
