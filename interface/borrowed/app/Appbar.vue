<script>
import Official from '@/components/app/Appbar.vue'
import { logo } from '@/interface/engine/menus'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'top-bar',
  uses: ['showBack', 'user', 'currentLibrary', 'currentLibraryName', 'currentLibraryIcon', 'isCastAvailable', 'isCasting', 'back', 'castClick', 'clickShowLibraryModal', 'clickShowSideDrawer'],
  facts: {
    back: (vm) => vm.showBack,
    signedIn: (vm) => !!vm.user,
    library: (vm) => (vm.user && vm.currentLibrary ? { name: vm.currentLibraryName, icon: vm.currentLibraryIcon } : null),
    logo: () => logo(),
    canCast: (vm) => !!(vm.isCastAvailable && vm.user),
    casting: (vm) => vm.isCasting
  },
  act: (vm) => ({
    goBack: () => vm.back(),
    goHome: () => vm.$router.push('/'),
    showLibraries: () => vm.clickShowLibraryModal(),
    cast: () => vm.castClick(),
    search: () => vm.$router.push('/search'),
    customize: () => vm.$router.push('/settings-nanohive'),
    openMenu: () => vm.clickShowSideDrawer()
  })
})
</script>
