import { app } from './app'
import { ownRecentSeries } from './shelves'

/* The series with the newest books, asked for separately from the other shelves. NH source: enhancements.js section 10,
   "CUSTOM EXPANDED RECENT SERIES SHELF" (lines 1686-1948). */
const settings = () => app.store.state.nhSettings

// The address of a cover isn't kept, only what it takes to work it out: this list is saved on the phone, and the address holds
// the server's and, on servers older than 2.17, the access token
const short = (series) => ({
  id: series.id,
  name: series.name,
  count: (series.books || []).length,
  books: (series.books || []).slice(0, 3).map((b) => ({ id: b.id, updatedAt: b.updatedAt, media: { coverPath: b.media?.coverPath } }))
})

export default {
  wanted: () => app.store.getters['libraries/getCurrentLibraryMediaType'] !== 'podcast' && ownRecentSeries(),

  data: () => ({ series: [] }),
  computed: {
    library: () => app.store.state.libraries.currentLibraryId,
    many: () => Math.max(1, parseInt(settings().recentSeriesCount, 10) || 12)
  },
  watch: {
    library: 'fetch',
    many: 'fetch'
  },
  methods: {
    async fetch() {
      const { library, many } = this
      if (!library) {
        this.series = []
        return
      }
      if (this.fetched === `${library}:${many}`) return
      const answer = await app.server.get(`/api/libraries/${library}/series?sort=addedAt&desc=1&limit=${many}&page=0`).catch(() => null)
      // The library can change while the request is out: don't show (or save) the old library's series
      if (this.library !== library) return
      // It didn't work: keep what is showing, and try again at the next occasion
      if (!answer?.results) return
      this.fetched = `${library}:${many}`
      this.series = answer.results.map(short)
      app.saved.setNhRecentSeriesCache(library, this.series)
    }
  },
  async mounted() {
    if (this.library) {
      const saved = await app.saved.getNhRecentSeriesCache(this.library)
      // Entries saved by older versions held cover addresses instead of books; those are skipped
      if (saved?.length && saved.every((s) => s.books)) this.series = saved
    }
    this.fetch()
  },

  facts: {
    series: (me) =>
      me.series.map((s) => ({
        id: s.id,
        name: s.name,
        count: s.count,
        get covers() {
          return s.books.map((book) => app.store.getters['globals/getLibraryItemCoverSrc'](book) || '')
        }
      }))
  },
  act: () => ({
    open: (id) => app.router.push(`/bookshelf/series/${id}`)
  })
}
