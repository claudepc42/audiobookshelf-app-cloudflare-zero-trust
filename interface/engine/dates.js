import { app } from './app'
import { onceThere } from './nanohive-server'

/* When you started and finished a book, and changing both. NH source: nhBdDates(), book-details.js:636-729.

   The finished date is Audiobookshelf's own and can always be changed. The started date can't: Audiobookshelf silently ignores
   any attempt (NH's own comment: "verified five ways"), so NanoHive's server keeps the one you set. Without that server it is
   only shown.

   `of` is { book, local }: the server's id of the book, and the id of the copy on this phone when that is the one you see. */
export default {
  data: () => ({ own: null, answered: false, savingStarted: false, savingFinished: false }),
  computed: {
    progress() {
      const { getters } = app.store
      return this.of.local ? getters['globals/getLocalMediaProgressById'](this.of.local) : getters['user/getUserMediaProgress'](this.of.book)
    }
  },
  created() {
    if (this.of.book) onceThere(this.ask)
  },
  methods: {
    async ask() {
      // Without an answer it stays read-only
      const answer = await app.server.get('/_nh/api/dates').catch(() => null)
      if (!answer) return
      this.answered = true
      this.own = answer.items?.[this.of.book]?.startedAt || null
    },
    // When saving fails, the date on the screen stays what it was
    async changeStarted(time) {
      this.savingStarted = true
      const saved = await app.server.post('/_nh/api/dates', { itemId: this.of.book, startedAt: time }).then(() => true, () => false)
      if (saved) this.own = time
      this.savingStarted = false
    },
    async changeFinished(time) {
      this.savingFinished = true
      const saved = await app.server.patch(`/api/me/progress/${this.of.book}`, { finishedAt: time }).then(() => true, () => false)
      if (saved && this.progress) this.progress.finishedAt = time
      this.savingFinished = false
    }
  },

  wanted: (of) => !!(of.book || of.local),
  shown: (me) => !!(me.own || me.progress?.startedAt || me.progress?.finishedAt),
  facts: {
    started: (me) => me.own || me.progress?.startedAt || null,
    finished: (me) => me.progress?.finishedAt || null,
    canChangeStarted: (me) => me.answered && app.store.getters.nhServerFeaturesOn,
    savingStarted: (me) => me.savingStarted,
    savingFinished: (me) => me.savingFinished
  },
  act: (me) => ({
    changeStarted: (time) => time && me.changeStarted(time),
    changeFinished: (time) => time && me.changeFinished(time)
  })
}
