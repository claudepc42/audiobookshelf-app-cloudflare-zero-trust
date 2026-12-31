<script>
import Official from '@/pages/connect.vue'
import ServerConnectForm from '@/interface/borrowed/connection/ServerConnectForm.vue'
import { borrow } from '@/interface/loader/borrow'

const PROJECT = 'https://github.com/advplyr/audiobookshelf-app'

export default borrow(Official, {
  part: 'connect-page',
  screen: true,
  holder: { class: 'theme-screen' },
  uses: ['deviceData'],
  facts: { ready: (vm) => !!vm.deviceData },
  act: (vm) => ({
    goHome: () => vm.$router.push('/'),
    openProject: () => window.open(PROJECT, '_blank')
  }),
  parts: {
    'connect-form': { shown: (vm) => !!vm.deviceData, draw: (h) => h(ServerConnectForm) }
  }
})
</script>
