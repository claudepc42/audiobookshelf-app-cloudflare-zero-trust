<script>
import Official from '@/components/bookshelf/LazyBookshelf.vue'
import BookRow from '../cards/LazyListBookCard.vue'
import SeriesCard from '../cards/LazySeriesCard.vue'
import CollectionCard from '../cards/LazyCollectionCard.vue'
import PlaylistCard from '../cards/LazyPlaylistCard.vue'
import { borrow } from '@/interface/loader/borrow'
import { beforeLook } from '@/interface/loader/themes'

const PARTS = { books: 'book-list', 'series-books': 'book-list', series: 'series-list', collections: 'collection-list', playlists: 'playlist-list' }
const CARDS = { 'book-list': BookRow, 'series-list': SeriesCard, 'collection-list': CollectionCard, 'playlist-list': PlaylistCard }

// How far each list was, to be there again when you come back
const reached = {}

/* Where you are in the list stays the same when another theme draws it: the first entry you see, and how far into its row. A
   piece says which entry is which with data-entry="<id>" on each of them. */
const page = () => window['bookshelf-wrapper']
const above = () => document.getElementById('bookshelf')?.offsetTop || 0

function notePlace(vm, piece) {
  // Already noted, before the look of the old theme went
  if (!page() || vm.justNoted) return
  const { scrollTop } = page()
  if (piece) {
    const edge = page().getBoundingClientRect().top + 1
    const first = [...page().querySelectorAll('[data-entry]')].find((entry) => entry.getBoundingClientRect().bottom > edge)
    const at = Math.max(0, vm.loaded.findIndex(({ id }) => id === first?.dataset.entry))
    vm.place = { at, into: scrollTop ? (vm.place?.at === at ? vm.place.into : 0) : -Infinity }
  } else {
    // As it is on the screen: by now the app may know the sizes of the next theme already
    const height = document.getElementById('shelf-0')?.getBoundingClientRect().height || vm.shelfHeight
    const row = Math.max(0, Math.floor((scrollTop - above()) / height))
    vm.place = { at: row * vm.entitiesPerShelf, into: scrollTop - above() - row * height }
  }
}
async function goToPlace(vm) {
  const { place } = vm
  if (!place || !page()) return
  for (let i = 0; i < 100 && (vm.isFetchingEntities || !vm.initialized); i++) await new Promise((done) => setTimeout(done, 50))
  if (vm.piece) while (vm.loaded.length <= place.at && (await vm.more()));
  await vm.$nextTick()
  if (vm.place !== place || !page()) return
  if (!vm.piece) page().scrollTop = Math.max(0, above() + Math.floor(place.at / vm.entitiesPerShelf) * vm.shelfHeight + place.into)
  else if (!place.at && place.into <= 0) page().scrollTop = 0
  else page().querySelector(`[data-entry="${vm.loaded[place.at]?.id}"]`)?.scrollIntoView()
}

/* The long lists. The official one makes cards by hand and puts them into a grid as you scroll. That stays quiet while a theme
   draws the list itself: it gets the entries as facts, and asks for more. */
export default borrow(Official, {
  part: (vm) => PARTS[vm.page],
  uses: ['page', 'user', 'entities', 'totalEntities', 'booksPerFetch', 'isFetchingEntities', 'initialized', 'hasFilter', 'orderBy', 'bookshelfListView', 'shelfHeight', 'entitiesPerShelf', 'localLibraryItems', 'routeFullPath', 'applyPayload', 'resetEntities', 'libraryItemUpdated', 'libraryItemRemoved', 'init', 'loadPage', 'clearFilter', 'destroyEntityComponents', 'entityIndexesMounted', 'entityComponentRefs', 'handleScroll', 'mountEntites', 'initSizeData'],
  logic: {
    data: () => ({ loaded: [], place: null, justNoted: false }),
    computed: {
      sizes() {
        return `${this.$interface.look('twoColumns')} ${this.$interface.look('plainShelves')}`
      }
    },
    watch: {
      // Another interface can want other sizes, once it is on the screen
      sizes() {
        if (this.piece) return
        notePlace(this)
        this.$nextTick(async () => {
          if (this.piece) return
          await this.resetEntities()
          goToPlace(this)
        })
      }
    },
    methods: {
      // The official list writes into a plain array, which nobody notices. This is what it has, from the first one on without a gap
      noteLoaded() {
        const gap = this.entities.findIndex((entity) => !entity)
        this.loaded = gap < 0 ? [...this.entities] : this.entities.slice(0, gap)
      },
      applyPayload(...args) {
        Official.methods.applyPayload.apply(this, args)
        this.noteLoaded()
      },
      async resetEntities() {
        await Official.methods.resetEntities.call(this)
        this.noteLoaded()
      },
      libraryItemUpdated(item) {
        Official.methods.libraryItemUpdated.call(this, item)
        this.noteLoaded()
      },
      libraryItemRemoved(item) {
        try {
          Official.methods.libraryItemRemoved.call(this, item)
        } finally {
          this.noteLoaded()
        }
      },
      async init() {
        const before = reached[this.routeFullPath]
        await Official.methods.init.call(this)
        if (!this.piece || !before) return
        while (this.loaded.length < before.entries && (await this.more()));
        this.$nextTick(() => page() && (page().scrollTop = before.top))
      },
      // Whether there were any
      async more() {
        const had = this.loaded.length
        if (!this.isFetchingEntities && had < this.totalEntities) await this.loadPage(Math.floor(had / this.booksPerFetch))
        return this.loaded.length > had
      }
    },
    created() {
      this.measure = () => {
        notePlace(this, this.drawnBy)
        this.justNoted = true
        this.$nextTick(() => (this.justNoted = false))
      }
      beforeLook.add(this.measure)
    },
    beforeDestroy() {
      beforeLook.delete(this.measure)
      if (this.piece) reached[this.routeFullPath] = { entries: this.loaded.length, top: page()?.scrollTop || 0 }
    }
  },
  entries: (vm) =>
    vm.loaded.map((entity) => ({
      id: entity.id,
      card: CARDS[vm.partName],
      props: vm.page === 'books' ? { orderBy: vm.orderBy } : {},
      entity,
      copy: vm.localLibraryItems.find((item) => item.libraryItemId === entity.id)
    })),
  facts: {
    entries: (vm) => vm.entries,
    total: (vm) => vm.totalEntities,
    loading: (vm) => !!vm.user && (vm.isFetchingEntities || !vm.initialized),
    offline: (vm) => !vm.user,
    filtered: (vm) => vm.page === 'books' && vm.hasFilter,
    rows: (vm) => vm.bookshelfListView
  },
  act: (vm) => ({
    open: (id) => vm.cardOf(id)?.clickCard(),
    play: (id) => vm.cardOf(id)?.play(),
    more: () => vm.more(),
    clearFilter: () => vm.clearFilter()
  }),
  quiet: ['handleScroll', 'mountEntites', 'initSizeData'],
  leave: notePlace,
  taken(vm) {
    vm.destroyEntityComponents()
    vm.entityIndexesMounted = []
    vm.entityComponentRefs = {}
  },
  back: (vm) => vm.resetEntities(),
  arrived: goToPlace
})
</script>
