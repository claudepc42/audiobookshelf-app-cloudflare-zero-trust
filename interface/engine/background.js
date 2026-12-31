import { app } from './app'

/* The cover that belongs to the screen you are on, for a theme that shows it behind everything. A book page has its own, a
   series has its first book's, Home has the one in front (see in-progress.js), and the other screens keep showing that. */
const SAVED = 'nh-home-bg-url'

export default {
  computed: {
    home: () => app.store.state.nhHomeCoverUrl,
    screen() {
      return this.$route.name || ''
    },
    kind() {
      if (this.screen.startsWith('item-id') || this.screen === 'bookshelf-series-id') return 'item'
      if (this.screen.startsWith('bookshelf') || ['settings', 'account', 'stats'].includes(this.screen)) return 'home'
      return null
    },
    cover() {
      if (!this.kind) return null
      if (this.screen === 'bookshelf-series-id') {
        const first = app.store.state.globals.series?.books?.[0]
        return first ? app.store.getters['globals/getLibraryItemCoverSrc'](first) : this.home
      }
      const book = this.kind === 'item' && this.$route.params?.id
      return book && !book.startsWith('local') ? app.store.getters['globals/getLibraryItemCoverSrcById'](book) : this.home
    }
  },
  watch: {
    // Only needed at the next start of the app, so it isn't written on every change
    home(url) {
      if (!url) return
      clearTimeout(this.saving)
      this.saving = setTimeout(this.save, 5000)
    }
  },
  methods: {
    save() {
      clearTimeout(this.saving)
      if (!this.home) return
      try {
        localStorage.setItem(SAVED, this.home)
      } catch (e) {}
    }
  },
  mounted() {
    if (this.home) return
    try {
      const saved = localStorage.getItem(SAVED)
      if (saved) app.store.commit('setNhHomeCoverUrl', saved)
    } catch (e) {}
  },
  beforeDestroy() {
    this.save()
  },

  facts: {
    cover: (me) => me.cover || '',
    kind: (me) => me.kind
  },
  act: () => ({})
}
