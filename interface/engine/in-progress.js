import { Dialog } from '@capacitor/dialog'
import { app } from './app'
import { openBookMenu } from './book-menu'
import { arriving, downloadBook, mayDownload } from './download'
import { home } from './home'
import { plainText } from './text'

/* The books you are in the middle of: "Continue listening" and "Continue reading" as one list. What each fact and each
   action means is in parts/in-progress.js. */
const settings = () => app.store.state.nhSettings
const progressOf = (item) => app.store.getters['user/getUserMediaProgress'](item.id) || item.userMediaProgress || null
const coverOf = (item) => app.store.getters['globals/getLibraryItemCoverSrc'](item) || ''

/* state: what only this list knows.
     arrived    downloads that were finished while it is shown. The shelves only know about them the next time they are loaded
     starting   the book that is about to play */
function factsOf(item, state) {
  const media = item.media || {}
  const about = media.metadata || {}
  // Audio needs a real length, not just tracks
  const canListen = Number(media.duration) > 0
  const canRead = !!(media.ebookFormat || media.ebookFile?.ebookFormat)
  return Object.freeze({
    id: item.id,
    kind: item.mediaType === 'podcast' ? 'podcast' : 'book',
    title: about.title || about.podcastTitle || '',
    author: about.authorName || about.author || '',
    narrator: about.narrators?.join(', ') || about.narrator || about.narratorName || '',
    // Some sources put a whole chain into one genre ("Fiction:Science Fiction:Military"): the last one says the most
    genre: about.genres?.length ? about.genres[0].split(':').pop().trim() : null,
    description: about.description ? plainText(about.description) : null,
    seconds: media.duration || 0,
    canListen,
    canRead,
    get downloaded() {
      return !!(item.localLibraryItem || state.arrived[item.id])
    },
    get canDownload() {
      return !this.downloaded && mayDownload(item)
    },
    get arriving() {
      return arriving(item.id)
    },
    // These change while the list stays the same, so they are looked up when a piece reads them
    get cover() {
      return coverOf(item)
    },
    get started() {
      return !!progressOf(item)
    },
    get percent() {
      const progress = progressOf(item)
      return Math.round(((canRead && !canListen ? progress?.ebookProgress : progress?.progress) || 0) * 100)
    },
    get secondsLeft() {
      const progress = progressOf(item)
      return progress && canListen ? Math.max(0, media.duration - (progress.currentTime || 0)) : null
    },
    get current() {
      return app.store.getters.getIsMediaStreaming(item.id)
    },
    get playing() {
      return this.current && app.store.state.playerIsPlaying
    },
    get starting() {
      return state.starting === item.id
    }
  })
}

export default {
  wanted: () => settings().showHeroCarousel,

  data: () => ({ focus: null, arrived: {}, starting: null }),
  computed: {
    items() {
      // "Separate" leaves them as two ordinary shelves on Home, "hidden" shows neither
      if (settings().continueReadingMode !== 'combine') return []
      const shelf = (id) => home.shelves.find((s) => s.id === id)?.entities || []
      return [...shelf('continue-listening'), ...shelf('continue-reading')]
    },
    books() {
      return this.items.map((item) => factsOf(item, this))
    }
  },
  methods: {
    find(id) {
      return this.items.find((item) => item.id === id)
    },
    // Off the list, the progress stays. true when it worked
    async remove(id) {
      const progress = this.find(id) && progressOf(this.find(id))
      if (!progress?.id) return false
      const answer = await app.server.get(`/api/me/progress/${progress.id}/remove-from-continue-listening`).catch((error) => {
        console.error('Failed to remove from continue listening', error)
        app.say('error', app.text('ToastFailedToUpdate'))
        return null
      })
      if (answer === null) return false
      home.drop(id)
      return true
    },
    // Asks first. true when it worked
    async reset(id) {
      const progress = this.find(id) && progressOf(this.find(id))
      if (!progress?.id) return false
      const { value } = await Dialog.confirm({ title: app.text('HeaderConfirm'), message: app.text('MessageConfirmDiscardProgress') })
      if (!value) return false
      const answer = await app.server.delete(`/api/me/progress/${progress.id}`).catch((error) => {
        console.error('Failed to reset progress', error)
        app.say('error', app.text('ToastFailedToUpdate'))
        return null
      })
      if (answer === null) return false
      // The downloaded copy keeps its own progress. Left alone it would be resumed and sent back to the server
      const local = app.store.getters['globals/getLocalMediaProgressByServerItemId'](id)
      if (local) {
        await app.db.removeLocalMediaProgress(local.id)
        app.store.commit('globals/removeLocalMediaProgressForItem', local.id)
      }
      app.store.commit('user/removeMediaProgress', progress.id)
      app.say('success', app.text('ToastProgressReset'))
      home.drop(id)
      return true
    },
    // A downloaded copy is played from the phone. Its own id has to go along for that, the player decides by the id;
    // casting can't play a file on the phone, so then it is the server's copy
    play(id) {
      const item = this.find(id)
      if (!item) return
      const local = item.localLibraryItem || this.arrived[id]
      this.starting = id
      app.bus.$emit('play-item', { libraryItemId: local && !app.store.state.isCasting ? local.id : item.id, serverLibraryItemId: item.id })
    },
    // Its menu can finish the book or forget the progress. Then it doesn't belong here any more
    async more(id) {
      const episode = this.find(id)?.recentEpisode?.id || null
      const putAway = await openBookMenu(id, episode)
      this.closeMenu()
      const unwatch = app.store.watch(
        () => {
          const progress = app.store.getters['user/getUserMediaProgress'](id, episode)
          return !progress || progress.isFinished
        },
        (gone) => gone && home.drop(id)
      )
      this.putAway = () => (putAway(), unwatch())
    },
    closeMenu() {
      this.putAway?.()
      this.putAway = null
    },
    bringToFront(id) {
      this.focus = id
      const item = this.find(id)
      if (item && coverOf(item)) app.store.commit('setNhHomeCoverUrl', coverOf(item))
    },
    hasArrived(local) {
      if (local?.libraryItemId) this.$set(this.arrived, local.libraryItemId, local)
    }
  },
  created() {
    home.read()
    app.bus.$on('new-local-library-item', this.hasArrived)
    // The player says so whenever a start is over, also when nothing came of it
    this.unsubscribe = app.store.subscribe(({ type }) => type === 'setPlayerDoneStartingPlayback' && (this.starting = null))
  },
  destroyed() {
    home.release()
    app.bus.$off('new-local-library-item', this.hasArrived)
    this.unsubscribe()
    this.closeMenu()
  },

  facts: {
    books: (me) => me.books,
    focus: (me) => me.focus,
    loading: () => home.loading
  },
  act: (me) => ({
    open: (id) => app.router.push(`/item/${id}`),
    continue: me.play,
    pause: () => app.bus.$emit('pause-item'),
    // Reading starts on the book page: it loads the whole book first, a shelf only has the short version
    read: (id) => app.router.push(`/item/${id}`),
    download: (id) => arriving(id) === null && downloadBook(id),
    more: me.more,
    remove: me.remove,
    reset: me.reset,
    focus: me.bringToFront
  })
}
