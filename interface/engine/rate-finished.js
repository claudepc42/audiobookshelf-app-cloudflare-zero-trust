import { app } from './app'
import { needRatings, rate, ratedByMe, ratingsOnFor } from './ratings'

/* Books you finished but never rated. NH source: nhRateFinished, enhancements.js:10770-10959. NanoHive asks for up to 60 books
   at once; here each one is asked for by itself, so it looks at the 20 finished last. */
const state = () => app.store.state

// What it learned about each book is kept while the app is open: Home is built anew at every visit
const known = {}

export default {
  wanted: () => app.store.getters['libraries/getCurrentLibraryMediaType'] !== 'podcast',
  shown: (me) => me.on && me.books.length > 0,

  data: () => ({ about: { ...known }, asking: {} }),
  computed: {
    // It has a switch of its own. Switching off all ratings leaves it on, as it always did
    on() {
      const { showRateFinished, ratingLibs } = state().nhSettings
      const library = app.store.getters['libraries/getCurrentLibrary']
      return !!library && app.store.getters.nhServerFeaturesOn && !state().nhRatingsDead && showRateFinished !== false && ratingsOnFor(ratingLibs, library)
    },
    unrated() {
      // Before the ratings are there every book looks unrated, which would mean 20 requests per visit
      if (!this.on || !state().nhRatingsBulk) return []
      return (state().user.user?.mediaProgress || [])
        .filter((p) => p?.isFinished && p.libraryItemId)
        .sort((a, b) => (b.finishedAt || b.lastUpdate || 0) - (a.finishedAt || a.lastUpdate || 0))
        .map((p) => p.libraryItemId)
        .filter((id) => !ratedByMe(id))
        .slice(0, 20)
    },
    books() {
      return this.unrated
        .map((id) => this.about[id])
        .filter((book) => book?.library === state().libraries.currentLibraryId)
        .slice(0, 10)
    }
  },
  watch: {
    // On the first screen of the app, neither the library nor NanoHive's server is known yet
    on: {
      immediate: true,
      handler(on) {
        if (on) needRatings()
      }
    },
    unrated: {
      immediate: true,
      handler(ids) {
        ids.forEach(this.learn)
      }
    }
  },
  methods: {
    async learn(id) {
      if (this.about[id] || this.asking[id]) return
      this.$set(this.asking, id, true)
      const item = await app.server.get(`/api/items/${id}?minified=1`).catch(() => null)
      this.$set(this.asking, id, false)
      if (!item) return
      const about = item.media?.metadata || {}
      known[id] = { id, library: item.libraryId, title: about.title || '', author: about.authorName || (about.authors || []).map((a) => a.name).join(', ') || '' }
      this.$set(this.about, id, known[id])
    }
  },

  facts: {
    books: (me) =>
      me.books.map(({ id, title, author }) => ({
        id,
        title,
        author,
        get cover() {
          return app.store.getters['globals/getLibraryItemCoverSrcById'](id)
        }
      })),
    starStep: () => state().nhSettings.starStep
  },
  act: () => ({
    rate: (id, stars) => rate(id, stars),
    open: (id) => app.router.push(`/item/${id}`)
  })
}
