<script>
import Official from '@/pages/bookshelf/index.vue'
import Shelf from '@/components/bookshelf/Shelf.vue'
import AuthorCard from '@/interface/borrowed/cards/AuthorCard.vue'
import BookCard from '@/interface/borrowed/cards/LazyBookCard.vue'
import BookRow from '@/interface/borrowed/cards/LazyListBookCard.vue'
import SeriesCard from '@/interface/borrowed/cards/LazySeriesCard.vue'
import { home } from '@/interface/engine/home'
import { arrangeShelves } from '@/interface/engine/shelves'
import { borrow } from '@/interface/loader/borrow'
import { factsOf } from '@/interface/loader/draw'
import { featuresOn } from '@/interface/loader/themes'

// Which card knows about the entries of a shelf, and how it gets them
const CARDS = {
  book: [BookRow, 'bookMount'],
  podcast: [BookRow, 'bookMount'],
  episode: [BookCard, 'bookMount'],
  series: [SeriesCard, 'seriesMount'],
  authors: [AuthorCard, 'author']
}
const idOf = (entity) => entity.recentEpisode?.id || entity.id
const kindOf = (shelf) => ({ podcast: 'book', authors: 'author' })[shelf.type] || shelf.type

// The same book can be on several shelves, so an entry is known by both
const on = (vm, ...cards) =>
  vm.cards
    .filter((card) => cards.includes(card.$options.extends))
    .map((card) => {
      const [shelf, ...id] = card.$vnode.key.split(' ')
      return (card.onShelf = card.onShelf || factsOf({ ...card.$options.entryFacts, id: () => card.$vnode.key, shelf: () => shelf, itself: () => id.join(' ') }, card))
    })

/* Home: the shelves in your order, with NanoHive's own around them. It also lets the engine know that it is open, because the
   engine reads the shelves from it. */
export default borrow(Official, {
  part: 'home-page',
  uses: ['shelves', 'isLoading', 'displayShelves', 'getShelfOrderKey', 'getShelfLabel', 'attemptingConnection', 'user'],
  logic: {
    computed: {
      displayShelves() {
        return featuresOn() ? arrangeShelves(this.shelves, this.getShelfOrderKey) : this.shelves
      }
    },
    created() {
      home.attach(this)
    },
    destroyed() {
      home.detach(this)
    }
  },
  entriesFor: 'shelves',
  entries: (vm) =>
    vm.displayShelves
      .filter((shelf) => CARDS[shelf.type])
      .flatMap((shelf) => {
        const [card, prop] = CARDS[shelf.type]
        return shelf.entities.map((entity) => ({ id: `${shelf.id} ${idOf(entity)}`, card, props: { [prop]: entity } }))
      }),
  facts: {
    loading: (vm) => !vm.shelves.length && !!vm.isLoading,
    refreshing: (vm) => vm.attemptingConnection || (vm.shelves.length > 0 && !!vm.isLoading),
    empty: (vm) => !vm.shelves.length && !vm.isLoading,
    signedIn: (vm) => !!vm.user
  },
  act: (vm) => ({ connect: () => vm.$router.push('/connect') }),
  parts: {
    shelves: {
      // The same as in the official drawing, for another screen
      official: (h, vm) => vm.displayShelves.map((shelf, i, { length }) => h(Shelf, { key: shelf.id, props: { label: vm.getShelfLabel(shelf), entities: shelf.entities, type: shelf.type }, style: { zIndex: length - i } })),
      facts: {
        shelves: (vm) => vm.displayShelves.map((shelf) => ({ id: shelf.id, name: vm.getShelfLabel(shelf), kind: kindOf(shelf), entries: shelf.entities.length })),
        books: (vm) => on(vm, BookRow, BookCard),
        series: (vm) => on(vm, SeriesCard),
        authors: (vm) => on(vm, AuthorCard)
      },
      act: (vm) => ({
        open: (id) => vm.cardOf(id)?.clickCard(),
        play(id) {
          const card = vm.cardOf(id)
          card?.recentEpisode ? card.playEpisode() : card?.play()
        },
        openSeries: (id) => vm.cardOf(id)?.clickCard(),
        openAuthor: (id) => vm.cardOf(id)?.act.open()
      })
    }
  }
})
</script>
