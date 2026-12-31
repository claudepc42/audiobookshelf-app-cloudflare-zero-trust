import savedPageRefresh from '@/mixins/savedPageRefresh'
import { app } from './app'

/* All narrators of the library. NH source: narrators page redesign (enhancements.js:6582-6794, "NARRATORS PAGE REDESIGN (A9)").
   One request for all books finds up to three covers for each of them: one request per narrator was NH's own measured cause of
   loads of 15 s and more on big libraries. The answer is long, so what comes out of it is kept on the phone, and the covers are
   there as soon as the page is. All books are looked through again only when somebody came, went or has another number of books,
   or after a day. */
const COVERS = 3
const DAY = 24 * 60 * 60 * 1000
const byName = (a, b) => String(a.name).localeCompare(String(b.name))
const nameOf = (narrator) => String(narrator.name || '')
const signOf = (narrators) => narrators.map((narrator) => `${nameOf(narrator)}:${narrator.numBooks}`).sort().join('|')
const savedCovers = (library) => app.server.savedResult(`narrator-covers:${library}`)

// Up to three books of each narrator, each with the version of its cover
function booksByNarrator(books) {
  const booksOf = {}
  books.forEach(({ id, updatedAt, media }) => {
    const names = media?.metadata?.narratorName
    if (!names) return
    names.split(', ').forEach((name) => {
      const some = (booksOf[name] = booksOf[name] || [])
      if (some.length < COVERS) some.push([id, updatedAt])
    })
  })
  return booksOf
}
// A cover that has changed since then is fine, too
const known = (address, version) => `${address}${address.includes('?') ? '&' : '?'}known=${version}`

// Those on their way: leaving the page and coming back doesn't start the same one again
const looks = new Map()
function lookThroughBooks(library, sign) {
  const saved = savedCovers(library)
  if (!looks.has(saved.key)) {
    const look = app.server
      .get(`/api/libraries/${library}/items?limit=0&sort=media.metadata.title`, { savedCopy: false })
      .then(async ({ results }) => {
        const booksOf = booksByNarrator(results)
        await saved.write({ sign, at: Date.now(), booksOf })
        return booksOf
      })
      .catch((error) => console.error('Failed to look through the books of the narrators', error))
      .finally(() => looks.delete(saved.key))
    looks.set(saved.key, look)
  }
  return looks.get(saved.key)
}

export default {
  // It has a screen of its own, and that one was never tied to NanoHive's look
  always: true,
  mixins: [savedPageRefresh],
  data: () => ({ all: [], booksOf: {}, loadedLibrary: null, loading: true, query: '', order: 'books' }),
  computed: {
    library: () => app.store.state.libraries.currentLibraryId,
    narrators() {
      const wanted = this.query.trim().toLowerCase()
      const list = this.all.filter((narrator) => nameOf(narrator).toLowerCase().includes(wanted))
      return list.sort(this.order === 'books' ? (a, b) => b.numBooks - a.numBooks || byName(a, b) : byName)
    }
  },
  watch: {
    // When this is the first screen, the library may not be known yet
    library(now) {
      if (now && !this.loadedLibrary) this.load()
    }
  },
  methods: {
    pathOf(narrator) {
      return `/bookshelf/library?filter=narrators.${this.$encode(narrator.name)}`
    },
    show(narrators) {
      this.all = narrators
      this.loading = false
      app.bus.$emit('bookshelf-total-entities', narrators.length)
    },
    async load() {
      const { library } = this
      if (!library) return
      this.loadedLibrary = library
      const still = () => this.library === library
      const url = `/api/libraries/${library}/narrators`
      this.watchFresh(url, (answer) => {
        if (!still()) return
        this.show(answer.narrators || [])
        this.findCovers(library)
      })
      const list = app.server.get(url).catch((error) => console.error('Failed to load narrators', error))
      const [answer, saved] = await Promise.all([list, savedCovers(library).read()])
      // Someone may have changed the library in the meantime
      if (!still()) return
      if (saved) this.booksOf = saved.booksOf
      this.show(answer?.narrators || [])
      this.findCovers(library)
    },
    async findCovers(library) {
      if (!this.all.length) return
      const sign = signOf(this.all)
      const saved = await savedCovers(library).read()
      const isFresh = saved?.sign === sign && Date.now() - saved.at < DAY
      const booksOf = isFresh ? saved.booksOf : await lookThroughBooks(library, sign)
      if (!booksOf || this.library !== library) return
      if (!isFresh) this.booksOf = booksOf
      // Those further down as well, so that only the first visit ever has to wait for them
      const books = Object.values(booksOf).flat()
      app.covers.saveAhead(books.map(([id, version]) => known(`/api/items/${id}/cover`, version)))
    },
    libraryChanged(library) {
      if (library === this.loadedLibrary) return
      this.booksOf = {}
      this.query = ''
      if (app.store.getters['libraries/getCurrentLibraryMediaType'] === 'book') return this.load()
      // Podcasts have none. Their own screen closes, on any other one there is just nobody
      this.loadedLibrary = library
      this.all = []
      if (app.router.currentRoute.path === '/bookshelf/narrators') app.router.replace('/bookshelf')
    }
  },
  mounted() {
    this.load()
    app.bus.$on('library-changed', this.libraryChanged)
  },
  beforeDestroy() {
    app.bus.$off('library-changed', this.libraryChanged)
  },

  facts: {
    narrators: (me) =>
      me.narrators.map((narrator) => ({
        id: narrator.id,
        name: narrator.name || '',
        books: narrator.numBooks || 0,
        covers: (me.booksOf[narrator.name] || []).map(([id, version]) => known(app.store.getters['globals/getLibraryItemCoverSrcById'](id), version)),
        path: me.pathOf(narrator)
      })),
    total: (me) => me.all.length,
    query: (me) => me.query,
    order: (me) => me.order,
    loading: (me) => me.loading
  },
  act: (me) => ({
    open: (id) => app.router.push(me.pathOf(me.all.find((narrator) => narrator.id === id))),
    search: (text) => (me.query = text),
    sort: (order) => (me.order = order)
  })
}
