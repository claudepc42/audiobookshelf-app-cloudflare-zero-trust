import { app } from './app'
import { averageOfSeries, needRatings } from './ratings'
import { coverOfSeries, fetchTextOfSeries, needExtras, textOfSeries } from './series-extras'
import { paragraphs } from './text'

/* What a series is about: its authors, how long it is, a cover and a description. The app itself only knows its name, so this
   is put together from its first books. NH source: nhSeriesHeader(), enhancements.js:3633-3823. */
const LOOKED_AT = 40

// The first book: 1 wins, then the other whole numbers, 1.5 and such after them, 0.5 after those, and books without a number last
function placeOf(book) {
  const number = parseFloat(book.media?.metadata?.series?.sequence)
  if (!Number.isFinite(number)) return 3000
  if (number < 1) return number + 2000
  return Number.isInteger(number) ? number : number + 1000
}

export default {
  data: () => ({ loading: true, books: [], total: 0 }),
  computed: {
    first() {
      return this.books.reduce((best, book) => (!best || placeOf(book) < placeOf(best) ? book : best), null)
    },
    name() {
      return this.books.map((book) => book.media?.metadata?.series?.name).find(Boolean) || ''
    },
    authors() {
      return [...new Set(this.books.map((book) => book.media?.metadata?.authorName).filter(Boolean))]
    },
    ids() {
      return this.books.map((book) => book.id).filter(Boolean)
    },
    finished() {
      return this.ids.filter((id) => app.store.getters['user/getUserMediaProgress'](id)?.isFinished).length
    }
  },
  watch: {
    // Its own description is asked for once it is known that there is one
    '$store.state.nhSeriesDescs': {
      immediate: true,
      handler() {
        fetchTextOfSeries(this.of.series)
      }
    }
  },
  methods: {
    async load() {
      const { series, library } = this.of
      if (!series || !library) return
      const filter = new URLSearchParams({ filter: `series.${this.$encode(series)}` })
      const answer = await app.server.get(`/api/libraries/${library}/items?${filter}&limit=${LOOKED_AT}&page=0&minified=1`).catch(() => null)
      this.books = answer?.results || []
      this.total = Math.max(answer?.total || 0, this.books.length)
      this.loading = false
      if (!this.books.length) return
      const { showRatings, showCardRatings } = app.store.state.nhSettings
      if (showRatings !== false && showCardRatings !== false) needRatings()
    }
  },
  mounted() {
    this.load()
    needExtras()
  },

  shown: (me) => me.loading || !!me.name,
  facts: {
    name: (me) => me.name,
    loading: (me) => me.loading,
    authors: (me) => me.authors,
    total: (me) => me.total,
    // Only when all of them are known
    seconds: (me) => (me.total > me.books.length ? null : me.books.reduce((sum, book) => sum + (book.media?.duration || 0), 0)),
    description: (me) => textOfSeries(me.of.series) || paragraphs(me.first?.media?.metadata?.description),
    cover: (me) => coverOfSeries(me.of.series) || (me.first?.id ? app.store.getters['globals/getLibraryItemCoverSrcById'](me.first.id) : ''),
    finished: (me) => me.finished,
    counted: (me) => me.ids.length,
    rating: (me) => averageOfSeries(me.ids)
  },
  act: () => ({})
}
