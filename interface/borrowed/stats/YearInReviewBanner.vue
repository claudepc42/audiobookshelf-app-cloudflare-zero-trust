<script>
import Official from '@/components/stats/YearInReviewBanner.vue'
import { app } from '@/interface/engine/app'
import { borrow } from '@/interface/loader/borrow'

/* The app asks the server for the year and makes pictures of it, each in a component of its own. For a theme they go on doing
   that where nobody sees them, and what they know becomes facts. */
const PICTURES = [
  { id: 'mine', ref: 'yearInReview', version: 'yearInReviewVariant', busy: 'processingYearInReview' },
  { id: 'short', ref: 'yearInReviewShort', busy: 'processingYearInReviewShort' },
  { id: 'server', ref: 'yearInReviewServer', version: 'yearInReviewServerVariant', busy: 'processingYearInReviewServer' }
]
const VERSIONS = 3
// The symbols in them come from these two fonts. A theme with symbols of its own hasn't loaded them yet, and then the pictures
// would show their names instead
const LETTERS = ['52px "Material Symbols Rounded"', '42px absicons']
const byId = (id) => PICTURES.find((one) => one.id === id)
const numbers = (vm) => vm.makers.mine?.yearStats || {}
const spent = (one) => (one ? { name: one.name || one.genre || '', seconds: one.time || 0 } : null)
const list = (all) => (all || []).map((one) => ({ id: one.name || one.genre, ...spent(one) }))

export default borrow(Official, {
  part: 'year-review',
  carries: ['showYearInReview', 'yearInReviewVariant', 'yearInReviewServerVariant'],
  keeps: /^stats-year-in-review/,
  uses: ['showYearInReview', 'yearInReviewYear', 'yearInReviewVariant', 'yearInReviewServerVariant', 'processingYearInReview', 'processingYearInReviewShort', 'processingYearInReviewServer', 'isAdminOrUp', 'clickShowYearInReview', 'refreshYearInReview', 'refreshYearInReviewServer'],
  logic: {
    data: () => ({ makers: {} }),
    methods: {
      async clickShowYearInReview() {
        const missing = LETTERS.filter((font) => !document.fonts.check(font))
        if (missing.length) await Promise.all(missing.map((font) => document.fonts.load(font))).catch(() => {})
        Official.methods.clickShowYearInReview.call(this)
      }
    },
    watch: {
      showYearInReview() {
        this.$nextTick(() => (this.makers = Object.fromEntries(PICTURES.map(({ id, ref }) => [id, this.$refs[ref] || null]))))
      }
    }
  },
  facts: {
    year: (vm) => vm.yearInReviewYear,
    shown: (vm) => vm.showYearInReview,
    loading: (vm) => vm.showYearInReview && !vm.makers.mine?.yearStats && (vm.processingYearInReview || !vm.makers.mine),
    seconds: (vm) => numbers(vm).totalListeningTime ?? null,
    sessions: (vm) => numbers(vm).totalListeningSessions ?? null,
    finished: (vm) => numbers(vm).numBooksFinished ?? null,
    listened: (vm) => numbers(vm).numBooksListened ?? null,
    authors: (vm) => list(numbers(vm).topAuthors),
    genres: (vm) => list(numbers(vm).topGenres),
    narrator: (vm) => spent(numbers(vm).mostListenedNarrator),
    month(vm) {
      const { month, time } = numbers(vm).mostListenedMonth || {}
      return time ? { start: new Date(vm.yearInReviewYear, month, 1).getTime(), seconds: time } : null
    },
    longest(vm) {
      const { title, duration } = numbers(vm).longestAudiobookFinished || {}
      return title ? { title, seconds: duration || 0 } : null
    },
    covers: (vm) => [...new Set([...(numbers(vm).finishedBooksWithCovers || []), ...(numbers(vm).booksWithCovers || [])])].map((id) => app.store.getters['globals/getLibraryItemCoverSrcById'](id)),
    pictures: (vm) => (vm.showYearInReview ? PICTURES : []).filter(({ id }) => id !== 'server' || vm.isAdminOrUp).map(({ id, version, busy }) => ({ id, picture: (!vm[busy] && vm.makers[id]?.dataUrl) || '', number: version ? vm[version] + 1 : 1, versions: version ? VERSIONS : 1 }))
  },
  act: (vm) => ({
    show: () => vm.clickShowYearInReview(),
    refresh() {
      vm.refreshYearInReview()
      if (vm.isAdminOrUp) vm.refreshYearInReviewServer()
    },
    share: (id) => vm.makers[id]?.share(),
    other(id) {
      const { version } = byId(id)
      if (version) vm[version] = (vm[version] + 1) % VERSIONS
    }
  })
})
</script>
