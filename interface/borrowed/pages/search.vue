<script>
import Official from '@/pages/search.vue'
import { photoOfAuthor } from '@/interface/borrowed/shared/author-photo'
import { coverOf } from '@/interface/engine/covers'
import { averageOf, fetchRatings, ratingsOn } from '@/interface/engine/ratings'
import { borrow } from '@/interface/loader/borrow'
import { featuresOn } from '@/interface/loader/themes'

const about = (hit) => hit.libraryItem.media?.metadata || {}
const none = { title: '', subtitle: '', author: '', covers: [], rating: null }
// What there is to say about a hit of each kind
const KINDS = [
  ['book', 'bookResults', (hit) => ({ title: about(hit).title || '', subtitle: about(hit).subtitle || '', author: about(hit).authorName || '', covers: [coverOf(hit.libraryItem)], rating: featuresOn() && ratingsOn(undefined, true) ? averageOf(hit.libraryItem.id) : null })],
  ['podcast', 'podcastResults', (hit) => ({ title: about(hit).title || '', author: about(hit).author || '', covers: [coverOf(hit.libraryItem)] })],
  ['episode', 'episodeResults', (hit) => ({ title: hit.libraryItem.recentEpisode.title || '', subtitle: about(hit).title || '', author: about(hit).author || '', covers: [coverOf(hit.libraryItem)] })],
  ['series', 'seriesResults', (hit) => ({ title: hit.series.name || '', covers: (hit.books || []).slice(0, 10).map(coverOf) })],
  ['author', 'authorResults', (hit) => ({ title: hit.name || '', covers: [photoOfAuthor(hit)] })],
  ['narrator', 'narratorResults', (hit) => ({ title: hit.name || '' })],
  ['tag', 'tagResults', (hit) => ({ title: hit.name || '' })]
]
const all = (vm) => KINDS.flatMap(([kind, list, facts]) => vm[list].map((hit, i) => ({ id: `${kind}-${i}`, kind, hit, facts })))
const copies = (vm) => all(vm).flatMap(({ id, hit }) => (hit._copies?.length > 1 ? vm.copiesOf(hit).copies.map((copy) => ({ ...copy, id: `${id}-${copy.id}`, of: id })) : []))

export default borrow(Official, {
  part: 'search',
  holder: { class: 'theme-screen' },
  uses: ['search', 'lastSearch', 'isFetching', 'bookResults', 'podcastResults', 'episodeResults', 'seriesResults', 'authorResults', 'narratorResults', 'tagResults', 'updateSearch', 'pathOf', 'copiesOf', 'goToFiltered'],
  logic: {
    mounted() {
      if (featuresOn() && ratingsOn(undefined, true)) fetchRatings()
    }
  },
  facts: {
    text: (vm) => vm.search || '',
    searched: (vm) => vm.lastSearch || '',
    busy: (vm) => vm.isFetching,
    hits: (vm) => all(vm).map(({ id, kind, hit, facts }) => ({ id, kind, ...none, library: hit._libraryName || '', ...facts(hit) })),
    copies: (vm) => copies(vm).map(({ id, of, library }) => ({ id, of, library: library || '' }))
  },
  act: (vm) => ({
    type(text) {
      vm.search = text
      vm.updateSearch(text)
    },
    open(id) {
      const { hit } = all(vm).find((one) => one.id === id)
      vm.goToFiltered(hit._libraryId, vm.pathOf(hit))
    },
    openCopy: (id) => copies(vm).find((copy) => copy.id === id).go()
  })
})
</script>
