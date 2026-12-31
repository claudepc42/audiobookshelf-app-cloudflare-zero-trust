<script>
import Official from '@/components/connection/ServerConnectForm.vue'
import { lastServer } from '@/interface/engine/last-server'
import { borrow } from '@/interface/loader/borrow'

const saved = (vm, id) => vm.serverConnectionConfigs.find((config) => config.id === id)
// A server that was saved without an address at home has no room for one yet
const type = (vm, field, text) => vm.$set(vm.serverConfig, field, text)

export default borrow(Official, {
  part: 'connect-form',
  popups: true,
  carries: ['showForm', 'showAuth', 'serverConfig', 'password', 'error', 'authMethods', 'oauth', 'showAddCustomHeaders'],
  logic: {
    methods: {
      init() {
        if (!this.takesOver()) Official.methods.init.call(this)
      }
    }
  },
  uses: ['init', 'showForm', 'showAuth', 'authMethods', 'showAddCustomHeaders', 'processing', 'serverConfig', 'password', 'error', 'oauth', 'networkConnected', 'serverConnectionConfigs', 'lastServerConnectionConfigId', 'isLocalAuthEnabled', 'isOpenIDAuthEnabled', 'checkIdUuid', 'checkIsUsingOldAuth', 'connectToServer', 'editServerConfig', 'removeServerConfigClick', 'showOldUserIdWarningDialog', 'showOldAuthWarningDialog', 'newServerConfigClick', 'submit', 'addCustomHeaders', 'openCfSsoLogin', 'saveLocalAddress', 'editServerAddress', 'submitAuth', 'clickLoginWithOpenId', 'showServerList'],
  facts: {
    step: (vm) => (!vm.showForm ? 'servers' : vm.showAuth ? 'person' : 'address'),
    servers: (vm) =>
      vm.serverConnectionConfigs.map((config) => ({
        id: config.id,
        name: config.name || '',
        address: config.address || '',
        user: config.username || '',
        last: config.id === (vm.lastServerConnectionConfigId || lastServer()),
        oldUser: !vm.checkIdUuid(config.userId),
        oldSignIn: !!config.version && vm.checkIsUsingOldAuth(config)
      })),
    saved: (vm) => !!vm.serverConfig.id,
    address: (vm) => vm.serverConfig.address || '',
    lanAddress: (vm) => vm.serverConfig.localAddress || '',
    user: (vm) => vm.serverConfig.username || '',
    hasPassword: (vm) => !!vm.password,
    withPassword: (vm) => vm.isLocalAuthEnabled,
    openId: (vm) => (vm.isOpenIDAuthEnabled ? vm.oauth.buttonText : ''),
    canCloudflare: (vm) => ['android', 'ios'].includes(vm.$platform),
    headers: (vm) => Object.keys(vm.serverConfig.customHeaders || {}).length,
    online: (vm) => !!vm.networkConnected,
    busy: (vm) => vm.processing,
    error: (vm) => vm.error || ''
  },
  act: (vm) => ({
    connect: (id) => vm.connectToServer(saved(vm, id)),
    change: (id) => vm.editServerConfig(saved(vm, id)),
    forget: (id) => vm.removeServerConfigClick(saved(vm, id)),
    explainOldUser: () => vm.showOldUserIdWarningDialog(),
    explainOldSignIn: () => vm.showOldAuthWarningDialog(),
    add: () => vm.newServerConfigClick(),
    typeAddress: (text) => type(vm, 'address', text),
    typeLanAddress: (text) => type(vm, 'localAddress', text),
    saveLanAddress: () => vm.saveLocalAddress(),
    next: () => vm.submit(false),
    customHeaders: () => vm.addCustomHeaders(),
    cloudflare: () => vm.openCfSsoLogin(),
    changeAddress: () => vm.editServerAddress(),
    typeUser: (text) => type(vm, 'username', text),
    typePassword: (text) => (vm.password = text),
    signIn: () => vm.submitAuth(),
    signInOpenId: () => vm.clickLoginWithOpenId(),
    forgetThis: () => vm.removeServerConfigClick(vm.serverConfig),
    back: () => vm.showServerList()
  })
})
</script>
