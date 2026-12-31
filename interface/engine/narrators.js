import savedPageRefresh from '@/mixins/savedPageRefresh'
import { app } from './app'

/* All narrators of the library. NH source: narrators page redesign (enhancements.js:6582-6794, "NARRATORS PAGE REDESIGN (A9)").
   One request for all books finds up to three covers for each of them: one request per narrator was NH's own measured cause of
   loads of 15 s and more on big libraries. */
const COVERS = 3
const byName = (a, b) => String(a.name).localeCompare(String(b.name))
const nameOf = (narrator) => String(narrator.name || '')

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
      this.watchFresh(url, (answer) => still() && this.show(answer.narrators || []))
      const answer = await app.server.get(url).catch((error) => console.error('Failed to load narrators', error))
      // Someone may have changed the library in the meantime
      if (!still()) return
      this.show(answer?.narrators || [])

      const books = `/api/libraries/${library}/items?limit=0&sort=media.metadata.title`
      const collect = (all) => still() && this.collectBooks(all?.results)
      this.watchFresh(books, collect)
      collect(await app.server.get(books).catch(() => null))
    },
    collectBooks(books) {
      if (!books) return
      const booksOf = {}
      books.forEach(({ id, media }) => {
        const names = media?.metadata?.narratorName
        if (!names) return
        names.split(', ').forEach((name) => {
          const some = (booksOf[name] = booksOf[name] || [])
          if (some.length < COVERS) some.push(id)
        })
      })
      this.booksOf = booksOf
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
        covers: (me.booksOf[narrator.name] || []).map((book) => app.store.getters['globals/getLibraryItemCoverSrcById'](book)),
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
