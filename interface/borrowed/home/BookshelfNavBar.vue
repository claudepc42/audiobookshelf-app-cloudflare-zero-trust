<script>
import Official from '@/components/home/BookshelfNavBar.vue'
import { arrangeTabs } from '@/interface/engine/menus'
import { borrow } from '@/interface/loader/borrow'
import { featuresOn } from '@/interface/loader/themes'

// 'bookshelf-series' -> 'series', and plain 'bookshelf' is Home
const idOf = (tab) => tab.routeName.replace(/^bookshelf-?/, '') || 'home'

export default borrow(Official, {
  part: 'tabs',
  uses: ['items', 'routeName', 'isPodcast'],
  logic: {
    computed: {
      items() {
        const items = Official.computed.items.call(this)
        return featuresOn() ? arrangeTabs(items, this.isPodcast) : items
      }
    },
    // The tabs are always the first thing on the page with the lists. Its own element has nothing to be found by, see frame.css
    mounted() {
      this.$el.parentElement?.classList.add('theme-lists')
    }
  },
  facts: {
    tabs: (vm) => vm.items.map((tab) => ({ id: idOf(tab), name: tab.text, path: tab.to, here: tab.routeName === vm.routeName })),
    podcasts: (vm) => vm.isPodcast
  },
  act: (vm) => ({
    go(id) {
      const tab = vm.items.find((item) => idOf(item) === id)
      if (tab && tab.routeName !== vm.routeName) vm.$router.push(tab.to)
    }
  })
})
</script>
