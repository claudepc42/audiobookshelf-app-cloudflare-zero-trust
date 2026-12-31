import { Preferences } from '@capacitor/preferences'
import { app } from './app'

/* Somebody who goes along while you listen. There are seven, and each one grows with the hours you hear and the books you finish
   while it is with you. What came before, or with another one, doesn't count for it.

   Nothing is counted while you listen, so it doesn't matter whether the screen is on. The server knows how long you have
   listened in all, and your progress says when a book was finished. It is enough to look now and then and to give what is new
   to whoever was with you. What each of them has is kept on this phone, for every account on its own.

   Only runs while a theme shows it. What you hear with another theme counts for nobody. */
const ALL = [1, 2, 3, 4, 5, 6, 7]
const POINTS = { hour: 10, book: 100 }
// Points a level begins with
const LEVELS = [0, 250, 1000, 2500, 5000]
// A book you only ticked off was not heard
const HEARD = 30 * 60 * 1000
const MINUTE = 60000

const keyOf = (account) => `companions:${account}`
const pointsOf = ({ seconds, books }) => Math.floor((seconds / 3600) * POINTS.hour) + books * POINTS.book
const levelOf = (points) => LEVELS.filter((from) => points >= from).length

// One after the other: leaving, coming back and choosing must not get in each other's way
let queue = Promise.resolve()
const inTurn = (what) => (queue = queue.then(what).catch((error) => console.error('[companions]', error)))

async function read(account) {
  try {
    const { value } = await Preferences.get({ key: keyOf(account) })
    if (value) return JSON.parse(value)
  } catch (error) {
    console.error('[companions] could not be read', error)
  }
  return { active: 1, total: null, done: [], away: false, each: {} }
}
const write = (account, saved) => Preferences.set({ key: keyOf(account), value: JSON.stringify(saved) })

const finishedBooks = () => (app.store.state.user.user?.mediaProgress || []).filter(({ isFinished, episodeId, libraryItemId }) => isFinished && !episodeId && libraryItemId)
// Enough of an id to know a book again
const short = ({ libraryItemId }) => libraryItemId.slice(0, 8)

// Gives what is new since the last look to the one who was there. Gives back whether the server answered
async function look(account, saved) {
  if (app.store.state.user.user?.id !== account) return false
  // Not get(): that may answer with a saved copy, and an old number would be given twice
  const stats = await app.server.request('GET', '/api/me/listening-stats', undefined, {}).catch(() => null)
  if (!stats || app.store.state.user.user?.id !== account) return false
  const total = stats.totalTime || 0
  // Which books, not when: the phone's clock and the server's are never quite the same
  const finished = finishedBooks()
  if (!saved.away && saved.total !== null) {
    const one = { seconds: 0, books: 0, shown: 1, ...saved.each[saved.active] }
    const books = finished.filter((book) => !saved.done.includes(short(book)) && book.finishedAt - (book.startedAt || book.finishedAt) > HEARD).length
    saved.each = { ...saved.each, [saved.active]: { ...one, seconds: one.seconds + Math.max(0, total - saved.total), books: one.books + books } }
  }
  Object.assign(saved, { total, done: finished.map(short), away: false })
  await write(account, saved)
  return true
}

export default {
  data: () => ({ saved: null }),
  computed: {
    account: () => app.store.state.user.user?.id || null,
    // Changes whenever a book is finished
    finished: () => finishedBooks().length
  },
  watch: {
    account: { immediate: true, handler: 'open' },
    finished() {
      // The server has to hear of it first
      setTimeout(this.refresh, 3000)
    }
  },
  methods: {
    open() {
      const { account } = this
      this.saved = null
      if (!account) return
      return inTurn(async () => {
        const saved = await read(account)
        if (this.account === account) this.saved = saved
        await this.update(account, saved)
      })
    },
    async update(account, saved) {
      this.looked = Date.now()
      if ((await look(account, saved)) && this.account === account) this.saved = { ...saved }
    },
    refresh() {
      if (this.account && this.saved) return inTurn(() => this.saved && this.update(this.account, this.saved))
    },
    comeBack() {
      if (!document.hidden && Date.now() - this.looked > MINUTE) this.refresh()
    },
    choose(id) {
      if (!ALL.includes(id) || !this.saved || this.saved.active === id) return
      return inTurn(async () => {
        const { account, saved } = this
        if (!saved) return
        await this.update(account, saved)
        saved.active = id
        await write(account, saved)
        if (this.account === account) this.saved = { ...saved }
      })
    },
    // The level it has now has been celebrated
    seen(id) {
      return inTurn(async () => {
        const { account, saved } = this
        const one = saved?.each[id]
        if (!one) return
        saved.each = { ...saved.each, [id]: { ...one, shown: levelOf(pointsOf(one)) } }
        await write(account, saved)
        if (this.account === account) this.saved = { ...saved }
      })
    }
  },
  mounted() {
    document.addEventListener('visibilitychange', this.comeBack)
    this.clock = setInterval(this.comeBack, 15 * MINUTE)
  },
  // Another theme takes over: what is heard until then still counts, what comes after doesn't
  beforeDestroy() {
    document.removeEventListener('visibilitychange', this.comeBack)
    clearInterval(this.clock)
    const { account, saved } = this
    if (!account || !saved) return
    inTurn(async () => {
      await look(account, saved)
      await write(account, { ...saved, away: true })
    })
  },

  facts: {
    active: (me) => me.saved?.active || 1,
    counting: (me) => !!me.saved && me.saved.total !== null,
    companions: (me) =>
      ALL.map((id) => {
        const one = { seconds: 0, books: 0, shown: 1, ...me.saved?.each[id] }
        const points = pointsOf(one)
        const level = levelOf(points)
        return { id, level, points, from: LEVELS[level - 1], to: LEVELS[level] || null, seconds: one.seconds, books: one.books, fresh: level > one.shown }
      })
  },
  act: (me) => ({
    choose: (id) => me.choose(id),
    seen: (id) => me.seen(id)
  })
}
