<script>
import Official from '@/components/app/SideDrawer.vue'
import { arrangeMenu } from '@/interface/engine/menus'
import { borrow } from '@/interface/loader/borrow'
import { openThemeList } from '@/interface/loader/theme-list'
import { customOn, featuresOn, switchCustom } from '@/interface/loader/themes'

const PATHS = { '/connect': 'connect', '/bookshelf': 'home', '/account': 'account', '/stats': 'stats', '/localMedia/folders': 'local-media', '/downloads': 'downloads', '/settings': 'settings', '/settings-nanohive': 'customize', '/logs': 'logs' }
const ACTIONS = { openWebClient: 'web-client', logout: 'switch-server', refreshCf: 'refresh-login' }
const idOf = (entry) => PATHS[entry.to] || ACTIONS[entry.action]

export default borrow(Official, {
  part: 'menu',
  uses: ['show', 'user', 'username', 'navItems', 'currentRoutePath', 'serverConnectionConfig', 'socketConnected', 'isOnLan', 'hasCustomHeaders', 'clickAction', 'disconnect'],
  logic: {
    computed: {
      navItems() {
        const entries = Official.computed.navItems.call(this)
        return featuresOn() ? arrangeMenu(entries) : entries
      }
    }
  },
  facts: {
    open: (vm) => vm.show,
    name: (vm) => (vm.user ? vm.username : ''),
    entries: (vm) => vm.navItems.map((entry) => ({ id: idOf(entry), name: entry.text, path: entry.to || '', here: !!entry.to && vm.currentRoutePath.startsWith(entry.to) })),
    customThemes: () => customOn(),
    connection: (vm) =>
      vm.serverConnectionConfig
        ? {
            through: vm.serverConnectionConfig.isSsoAuth ? 'cloudflare' : vm.hasCustomHeaders ? 'headers' : 'server',
            connected: vm.socketConnected,
            hasLan: !!vm.serverConnectionConfig.localAddress,
            overLan: vm.isOnLan,
            address: vm.serverConnectionConfig.address || ''
          }
        : null,
    version: (vm) => vm.$config.version,
    ourVersion: (vm) => vm.$config.cfztVersion
  },
  act: (vm) => ({
    go(id) {
      const entry = vm.navItems.find((item) => idOf(item) === id)
      if (entry?.action) return vm.clickAction(entry.action)
      if (entry) vm.$router.push(entry.to)
    },
    close: () => (vm.show = false),
    openThemes: () => openThemeList(),
    toggleThemes: () => switchCustom(),
    disconnect: () => vm.disconnect()
  })
})
</script>
