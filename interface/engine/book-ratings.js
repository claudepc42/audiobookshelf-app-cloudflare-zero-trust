import { app } from './app'
import { ratingsOn } from './ratings'
import { fetchExtras, photoOf } from './series-extras'

/* The stars and reviews of one book: everyone's, and yours to give. NH source: the ratings widget in book-details.js. The
   average on cards comes from ratings.js, which asks for all books at once.

   `of` is { book, library }: the server's id of the book and the library it is in. */
const TRIES = 6
const settings = () => app.store.state.nhSettings
const libraryOf = (id) => app.store.state.libraries.libraries.find((library) => library.id === id)
// "Always show" keeps the stars on the page even on a server without NanoHive, where a tap says why they don't work
const always = () => settings().nhServerMode === 'show'

export default {
  data: () => ({ ratings: null, asking: false, gone: false, tries: 0, writing: false, draft: '', status: '' }),
  computed: {
    me() {
      const { user } = app.store.state.user
      return user?.id ? { id: String(user.id), admin: !!app.store.getters['user/getIsAdminOrUp'] } : null
    },
    off: () => !ratingsOn(app.store.getters['libraries/getCurrentLibrary']),
    // Newest first
    all() {
      return Object.entries(this.ratings || {})
        .filter(([, rating]) => typeof rating?.stars === 'number')
        .map(([id, rating]) => ({ ...rating, id }))
        .sort((a, b) => (b.ts || 0) - (a.ts || 0))
    },
    mine() {
      return (this.me && this.ratings?.[this.me.id]) || null
    }
  },
  created() {
    this.load()
    fetchExtras()
  },
  methods: {
    async load() {
      const { book } = this.of
      if (!book || this.asking || this.off || app.store.state.nhRatingsDead) return
      this.asking = true
      try {
        // An admin gets the real names, also of those who hide theirs from everyone else. NH source: book-details.js:1082
        const answer = await app.server.get(`/_nh/api/${this.me?.admin ? 'ratings-admin' : 'ratings'}?item=${encodeURIComponent(book)}`)
        this.asking = false
        this.ratings = answer?.items?.[book] || {}
        this.tries = 0
      } catch (error) {
        this.asking = false
        // A server without NanoHive says 404, and asking again won't change that. The rest of the app gets to know it too
        if (error?.status === 404) {
          if (always()) return
          this.gone = true
          app.store.commit('setNhRatingsDead', true)
          return
        }
        // Anything else may pass. NH source: nhRtRetry, book-details.js:974-984
        this.tries++
        if (this.tries > TRIES) this.gone = true
        else this.timer = setTimeout(() => this.load(), 1200 * this.tries)
      }
    },
    // 0 stars take the rating away, together with the review
    async save(stars, review, user) {
      const { book } = this.of
      this.status = 'saving'
      try {
        const answer = await app.server.post(user ? '/_nh/api/ratings-admin' : '/_nh/api/ratings', { itemId: book, stars, review, ...(user && { forUser: user }) })
        this.ratings = answer?.items?.[book] || {}
        this.status = ''
        app.store.commit('patchNhRatingsBulkItem', { itemKey: book, ratings: this.ratings })
      } catch (error) {
        this.status = 'failed'
        if (error?.status === 404) app.needsServer()
      }
    }
  },
  beforeDestroy() {
    clearTimeout(this.timer)
  },

  wanted: (of) => !!of.book && ratingsOn(libraryOf(of.library)),
  shown: (me) => !me.off && (always() || !(me.gone || app.store.state.nhRatingsDead)),
  facts: {
    average: (me) => (me.all.length ? me.all.reduce((sum, { stars }) => sum + stars, 0) / me.all.length : 0),
    count: (me) => me.all.length,
    reviews: (me) => me.all.filter(({ review }) => review).length,
    step: () => Number(settings().starStep) || 0.5,
    canRate: (me) => !!me.me,
    mine: (me) => me.mine && { stars: me.mine.stars, review: me.mine.review || '' },
    writing: (me) => me.writing,
    draft: (me) => me.draft,
    status: (me) => me.status,
    everyone: (me) =>
      me.all.map(({ id, user, stars, review, ts, anon, hidden }) => ({
        id,
        name: user || '',
        you: id === me.me?.id,
        photo: photoOf(id) || '',
        stars,
        review: review || '',
        when: ts || null,
        hidden: !!(anon || hidden),
        canRemove: !!me.me?.admin && id !== me.me.id
      }))
  },
  act: (me) => ({
    rate: (stars) => me.save(stars, me.writing ? me.draft : me.mine?.review || ''),
    // The text stays until it is saved, also when you close it in between
    write() {
      me.writing = !me.writing
      if (me.writing && !me.draft) me.draft = me.mine?.review || ''
    },
    type: (text) => (me.draft = text),
    saveReview() {
      me.writing = false
      return me.save(me.mine?.stars || 5, me.draft)
    },
    remove() {
      me.writing = false
      me.draft = ''
      return me.save(0, '')
    },
    removeFrom: (user) => me.save(0, '', user)
  })
}
