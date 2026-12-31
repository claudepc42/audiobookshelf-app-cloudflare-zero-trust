<script>
import Official from '@/components/readers/Reader.vue'
import { coverOf } from '@/interface/engine/covers'
import { borrow, within } from '@/interface/loader/borrow'

// What is in the settings of an epub: from which list of the app, or from where to where
const CHOICES = { theme: 'themeItems', font: 'fontItems', spread: 'spreadItems', navigateWithVolume: 'navigateWithVolumeItems', navigateWithVolumeWhilePlaying: 'onOffToggleButtonItems', keepScreenAwake: 'onOffToggleButtonItems' }
const NUMBERS = { fontScale: [5, 300], lineSpacing: [100, 300], textStroke: [0, 300] }
const SETTINGS = [['theme', 'LabelTheme'], ['font', 'LabelFontFamily'], ['fontScale', 'LabelFontScale'], ['lineSpacing', 'LabelLineSpacing'], ['textStroke', 'LabelFontBoldness'], ['spread', 'LabelLayout'], ['navigateWithVolume', 'LabelNavigateWithVolume'], ['navigateWithVolumeWhilePlaying', 'LabelNavigateWithVolumeWhilePlaying'], ['keepScreenAwake', 'LabelKeepScreenAwake']]
const STEP = 5

const file = (href) => String(href || '').split('#')[0]
const chapters = (list, depth = 0) => (list || []).flatMap(({ href, label, subitems }) => [{ href, name: String(label || '').trim(), depth }, ...chapters(subitems, depth + 1)])
// Where you are in an epub. It says so every time it has turned the page
const section = ({ currentLocationCfi, rendition }) => (currentLocationCfi ? file(rendition?.location?.start?.href) : '')

function contents(vm) {
  const { book } = vm
  if (!book) return []
  if (vm.isComic) return book.cleanedPageNames.map((name, i) => ({ id: i + 1, name, depth: 0, here: i + 1 === book.page }))
  if (!vm.isEpub) return []
  const now = section(book)
  const all = chapters(book.chapters)
  const here = all.findIndex(({ href }) => now && file(href) === now)
  return all.map(({ name, depth }, i) => ({ id: i, name, depth, here: i === here }))
}

// What a comic says about itself can be in several boxes
const details = (all) => Object.entries(all || {}).flatMap(([name, value]) => (value && typeof value === 'object' ? details(value) : value ? [{ id: name, name, value: String(value) }] : []))

// Only what happens on the page of the book is meant for it. In an epub the page is a window of its own
const onPage = ({ target }) => target.ownerDocument !== document || !!target.closest?.('.theme-book')

export default borrow(Official, {
  part: 'reader',
  uses: ['show', 'title', 'selectedLibraryItem', 'ebookType', 'isEpub', 'isComic', 'isPdf', 'showingToolbar', 'ereaderSettings', 'fontScale', 'lineSpacing', 'textStroke', 'themeItems', 'fontItems', 'spreadItems', 'navigateWithVolumeItems', 'onOffToggleButtonItems', 'next', 'prev', 'goToChapter', 'settingsUpdated', 'closeEvt', 'showToolbar', 'hideToolbar', 'toggleToolbar', 'readerMounted', 'touchstart', 'touchend', 'touchIdentifier'],
  shown: (vm) => vm.show,
  taken: (vm) => vm.show && vm.$showHideStatusBar(true),
  back: (vm) => vm.show && vm.$showHideStatusBar(vm.showingToolbar),
  frame: (drawing, h) => [h('div', { class: 'theme-book' }, within(drawing, /^readers-/))],
  logic: {
    // Whoever draws the pages of this kind of book
    data: () => ({ book: null }),
    watch: {
      show(open) {
        if (!open) this.book = null
      }
    },
    methods: {
      readerMounted() {
        this.book = this.$refs.readerComponent
        Official.methods.readerMounted.call(this)
      },
      /* The app takes the phone's own bar away while you read and brings it back with its toolbar. In a theme everything would jump
         with every tap then, and the page would be laid out anew, so there the bar stays */
      showToolbar() {
        if (!this.piece) return Official.methods.showToolbar.call(this)
        this.showingToolbar = true
      },
      hideToolbar() {
        if (!this.piece) return Official.methods.hideToolbar.call(this)
        this.showingToolbar = false
      },
      // The back button thinks of the reader first, even when the big player lies over it
      closeEvt() {
        if (this.piece && this.$store.state.playerIsFullscreen) this.$eventBus.$emit('minimize-player')
        else Official.methods.closeEvt.call(this)
      },
      touchstart(event) {
        if (!this.piece || onPage(event)) return Official.methods.touchstart.call(this, event)
        this.touchIdentifier = null
      },
      touchend(event) {
        if (!this.piece || onPage(event)) Official.methods.touchend.call(this, event)
      }
    }
  },
  facts: {
    open: (vm) => !!vm.show,
    title: (vm) => vm.title,
    cover: (vm) => (vm.selectedLibraryItem ? coverOf(vm.selectedLibraryItem) : ''),
    kind: (vm) => vm.ebookType || '',
    loading: (vm) => !vm.book || !!(vm.isEpub ? vm.book.inittingDisplay : vm.isComic ? vm.book.loading : vm.isPdf && !vm.book.numPages),
    page: (vm) => (vm.isEpub ? vm.book?.currentLocationNum : vm.book?.page) ?? null,
    pages: (vm) => (vm.isEpub ? vm.book?.totalLocations : vm.book?.numPages) ?? null,
    percent(vm) {
      if (vm.isEpub) return vm.book?.progress ?? null
      return vm.book?.numPages ? Math.round((vm.book.page / vm.book.numPages) * 100) : null
    },
    tools: (vm) => vm.showingToolbar,
    contents,
    details: (vm) => (vm.isComic ? details(vm.book?.comicMetadata) : []),
    settings: (vm) =>
      (vm.isEpub ? SETTINGS : []).map(([id, label]) => {
        const items = CHOICES[id] ? vm[CHOICES[id]] : []
        const [from = null, to = null] = NUMBERS[id] || []
        return { id, name: vm.$strings[label], kind: CHOICES[id] ? 'choice' : 'number', value: String(vm.ereaderSettings[id]), choices: items.map(({ value }) => String(value)), choiceNames: items.map(({ text }) => text), from, to, step: NUMBERS[id] ? STEP : null }
      })
  },
  act: (vm) => ({
    next: () => vm.next(),
    previous: () => vm.prev(),
    go(id) {
      if (vm.isComic) return vm.book?.setPage(id)
      const { href } = chapters(vm.book?.chapters)[id] || {}
      if (href) vm.goToChapter(href)
    },
    set(id, value) {
      if (CHOICES[id]) {
        const picked = vm[CHOICES[id]].find((item) => String(item.value) === String(value))
        if (!picked) return
        vm.ereaderSettings[id] = picked.value
      } else {
        const [from, to] = NUMBERS[id]
        if (!Number(value) && Number(value) !== 0) return
        vm.ereaderSettings[id] = Math.min(to, Math.max(from, Math.round(Number(value))))
      }
      vm.settingsUpdated()
    },
    toggleTools: () => vm.toggleToolbar(),
    close: () => (vm.show = false)
  })
})
</script>
