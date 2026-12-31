import { app } from './app'

/* All libraries of books in numbers, for the admin. Audiobookshelf counts most of it itself, once per library; genres are put
   together so none counts twice. NH source: nhLsGlanceFetch(), enhancements.js:12723-12759. */
export default {
  // It was never tied to NanoHive's look
  always: true,
  data: () => ({ known: {}, asked: [] }),
  computed: {
    libraries: () => (app.store.state.libraries.libraries || []).filter((library) => library.mediaType === 'book'),
    all() {
      return this.libraries.map((library) => this.known[library.id]).filter(Boolean)
    }
  },
  // On the first screen of the app, the libraries are not known yet
  watch: {
    libraries: 'count'
  },
  methods: {
    sum(name) {
      return this.all.reduce((sum, one) => sum + (one[name] || 0), 0)
    },
    count() {
      this.libraries.forEach(async ({ id }) => {
        if (this.asked.includes(id)) return
        this.asked.push(id)
        const [stats, series] = await Promise.all([app.server.get(`/api/libraries/${id}/stats`).catch(() => null), app.server.get(`/api/libraries/${id}/series?limit=1`).catch(() => null)])
        if (stats) this.$set(this.known, id, { ...stats, totalSeries: typeof series?.total === 'number' ? series.total : 0 })
      })
    }
  },
  mounted() {
    this.count()
  },

  wanted: () => app.store.getters['user/getIsAdminOrUp'],
  shown: (me) => me.all.length > 0,
  facts: {
    books: (me) => me.sum('totalItems'),
    authors: (me) => me.sum('totalAuthors'),
    series: (me) => me.sum('totalSeries'),
    genres: (me) => new Set(me.all.flatMap((one) => (one.genresWithCount || []).map(({ genre }) => genre))).size,
    seconds: (me) => me.sum('totalDuration'),
    size: (me) => me.sum('totalSize')
  },
  act: () => ({})
}
