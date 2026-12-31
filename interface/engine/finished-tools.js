import { app } from './app'

/* The books you finished lately, to correct the date, and those that are almost done but were left at 97 %, to finish them for
   good. Both go through Audiobookshelf's own progress. NH source: nhFdRows, nhFdPatch, and nhAmfList (enhancements.js:12183). */
const HOW_MANY = 6
const ALMOST = 0.94
// Not the moment it gets that far, only once you have really moved on: three days later, with another book in between
const LEFT_ALONE = 3 * 24 * 3600 * 1000

const farOf = (progress) => Math.max(progress.progress || 0, progress.ebookProgress || 0)
const coverOf = (book) => app.store.getters['globals/getLibraryItemCoverSrcById'](book)

export default {
  // It was never tied to NanoHive's look
  always: true,
  data: () => ({ titles: {} }),
  computed: {
    all: () => app.store.state.user.user?.mediaProgress || [],
    finished() {
      return this.all
        .filter((progress) => progress?.isFinished && progress.libraryItemId)
        .sort((a, b) => (b.finishedAt || b.lastUpdate || 0) - (a.finishedAt || a.lastUpdate || 0))
        .slice(0, HOW_MANY)
    },
    almost() {
      const now = Date.now()
      const last = (progress) => progress.lastUpdate || 0
      return this.all
        .filter((progress) => {
          if (!progress || progress.isFinished || !progress.libraryItemId || progress.episodeId) return false
          if (farOf(progress) < ALMOST || farOf(progress) >= 1 || now - last(progress) < LEFT_ALONE) return false
          return this.all.some((other) => other && other !== progress && other.libraryItemId && last(other) > last(progress))
        })
        .sort((a, b) => last(b) - last(a))
        .slice(0, HOW_MANY)
    },
    books() {
      return [...new Set([...this.finished, ...this.almost].map((progress) => progress.libraryItemId))]
    }
  },
  watch: {
    books: { immediate: true, handler: 'fetchTitles' }
  },
  methods: {
    // Each book is looked up once. One that can't be found any more isn't asked for again with every change
    fetchTitles() {
      this.asked = this.asked || new Set()
      this.books.forEach(async (book) => {
        if (this.asked.has(book)) return
        this.asked.add(book)
        const item = await app.server.get(`/api/items/${book}?minified=1`).catch(() => null)
        const title = item?.media?.metadata?.title
        if (title) this.$set(this.titles, book, title)
      })
    },
    async change(book, changes, failed) {
      const done = await app.server.patch(`/api/me/progress/${book}`, changes).then(
        () => true,
        (error) => {
          console.error('Failed to patch progress', error)
          app.say('error', app.text(failed))
        }
      )
      const progress = done && this.all.find((one) => one.libraryItemId === book)
      if (progress) Object.assign(progress, changes, changes.isFinished && { progress: 1, finishedAt: Date.now() })
    }
  },

  wanted: () => app.store.state.nhSettings.showFinishedBookTools !== false,
  shown: (me) => me.finished.length + me.almost.length > 0,
  facts: {
    finished: (me) => me.finished.map(({ libraryItemId: id, finishedAt }) => ({ id, title: me.titles[id] || '…', cover: coverOf(id), when: finishedAt || null })),
    almost: (me) => me.almost.map((progress) => ({ id: progress.libraryItemId, title: me.titles[progress.libraryItemId] || '…', cover: coverOf(progress.libraryItemId), percent: Math.floor(farOf(progress) * 100) }))
  },
  act: (me) => ({
    changeDate: (book, time) => time && me.change(book, { finishedAt: time }, 'ToastFailedToUpdate'),
    finish: (book) => me.change(book, { isFinished: true }, 'ToastItemMarkedAsFinishedFailed')
  })
}
