<template>
  <div class="w-full h-full min-h-full relative">
    <!-- Refreshing in the background: a thin strip over the top of the page, so nothing is pushed down and back up -->
    <transition name="nh-refresh">
      <div v-if="attemptingConnection || (shelves.length && isLoading)" class="nh-refresh-strip absolute top-0 left-0 w-full z-40 flex items-center justify-center pointer-events-none">
        <widgets-loading-spinner />
        <p class="pl-2 text-xs text-fg-muted">{{ attemptingConnection ? $strings.MessageAttemptingServerConnection : $strings.MessageRefreshing }}</p>
        <div class="nh-refresh-line" />
      </div>
    </transition>

    <div class="w-full" :class="{ 'pb-3': altViewEnabled }">
      <div v-if="nhThemeActive && !currentLibraryIsPodcast" id="nh-welcome" class="px-5 pb-3" style="padding-top: 15px">
        <!-- NH source uses a muted gray (--nh-muted-2) here; whether it
             follows the accent color instead is a user toggle (Nano Hive
             Customizations > Greeting Label Uses Accent Color). -->
        <p class="text-xs tracking-widest" :style="{ color: nhSettings.greetingUsesAccent ? 'var(--nh-amber)' : 'var(--nh-muted-2)', textTransform: 'uppercase', letterSpacing: '0.12em' }">{{ greetingLine }}</p>
        <h2 class="mt-1 text-2xl font-medium leading-tight" style="font-family: var(--nh-serif); color: var(--nh-text-1)">Welcome back, {{ username }}</h2>
      </div>
      <nh-hero-carousel v-if="nhThemeActive && nhSettings.showHeroCarousel" :slides="continueListeningItems" :advance-seconds="nhSettings.carouselTiming" @slide-removed="onHeroSlideRemoved" />
      <nh-recent-series-shelf v-if="showRecentSeriesShelf" />
      <nh-rate-finished-shelf v-if="nhThemeActive && !currentLibraryIsPodcast" />
      <template v-for="(shelf, index) in displayShelves">
        <bookshelf-shelf :key="shelf.id" :label="getShelfLabel(shelf)" :entities="shelf.entities" :type="shelf.type" :style="{ zIndex: displayShelves.length - index }" />
      </template>
    </div>

    <div v-if="!shelves.length && !isLoading" class="absolute top-0 left-0 w-full h-full flex items-center justify-center">
      <div>
        <p class="mb-4 text-center text-xl">
          {{ $strings.MessageBookshelfEmpty }}
        </p>
        <div class="w-full" v-if="!user">
          <div class="flex justify-center items-center mb-3">
            <span class="material-symbols text-error text-lg">cloud_off</span>
            <p class="pl-2 text-error text-sm">{{ $strings.MessageAudiobookshelfServerNotConnected }}</p>
          </div>
        </div>
        <div class="flex justify-center">
          <ui-btn v-if="!user" small @click="$router.push('/connect')" class="w-32">{{ $strings.ButtonConnect }}</ui-btn>
        </div>
      </div>
    </div>
    <div v-else-if="!shelves.length && isLoading && !attemptingConnection" class="absolute top-0 left-0 z-50 w-full h-full flex items-center justify-center">
      <ui-loading-indicator :text="$strings.MessageLoading" />
    </div>
  </div>
</template>

<script>
// The shelves from the last time this page was open, kept in memory. The page is destroyed and rebuilt
// on every tab switch, and the stored copy is read asynchronously, so without this the page was blank
// for most of a second each time you came back to Home. Keyed by server, user and library.
let lastShelves = { key: null, shelves: [] }

export default {
  props: {},
  data() {
    // A method rather than a computed property: computed properties don't exist yet while data() runs
    const key = this.getMemoryShelvesKey()
    const shelves = key && lastShelves.key === key ? lastShelves.shelves : []
    return {
      shelves,
      // Showing last time's shelves while the fresh ones load: skip the "loading" bar, which pushes
      // everything down and back up again
      refreshingInPlace: shelves.length > 0,
      isFirstNetworkConnection: true,
      lastServerFetch: 0,
      lastServerFetchLibraryId: null,
      lastLocalFetch: 0,
      localLibraryItems: [],
      isLoading: false,
      offlineTimer: null
    }
  },
  watch: {
    networkConnected(newVal) {
      // Update shelves when network connect status changes
      console.log(`[categories] Network changed to ${newVal} - fetch categories. ${this.lastServerFetch}/${this.lastLocalFetch}`)

      if (!newVal) {
        // Switching Wi-Fi to mobile data drops the connection for a moment. Wait before acting on it, so a brief
        // drop does not swap the shelves to the offline view and back (the flicker).
        clearTimeout(this.offlineTimer)
        this.offlineTimer = setTimeout(() => {
          this.offlineTimer = null
          console.log(`[categories] networkConnected false so fetching categories`)
          this.fetchCategories()
        }, 3000)
        return
      }

      if (newVal) {
        // Back within a few seconds of dropping: the shelves on screen are still current, so leave them alone
        if (this.offlineTimer) {
          clearTimeout(this.offlineTimer)
          this.offlineTimer = null
          if (this.lastServerFetch) {
            console.log(`[categories] network dropped and came back within 3s so keeping the shelves as they are`)
            return
          }
        }

        // Fetch right away the first time network connects
        if (this.isFirstNetworkConnection) {
          this.isFirstNetworkConnection = false
          console.log(`[categories] networkConnected true first network connection. lastServerFetch=${this.lastServerFetch}`)
          this.fetchCategories()
          return
        }

        setTimeout(() => {
          // Using timeout because making this fetch as soon as network gets connected will often fail on Android
          console.log(`[categories] networkConnected true so fetching categories. lastServerFetch=${this.lastServerFetch}`)
          this.fetchCategories()
        }, 4000)
      }
    },
    user(newVal, oldVal) {
      if (!newVal) lastShelves = { key: null, shelves: [] }
      // Logging out clears the shelves. Logging in must not: at startup the shelves shown from the stored copy
      // were being wiped here, leaving the home page without a carousel for about 2 seconds.
      if (!newVal && oldVal) this.shelves = []
      // The fetch below is skipped when one ran in the last 5 seconds. After the shelves were just emptied that
      // left the page on "Bookshelf empty" until the next refresh (seen after opening and closing the app
      // several times), so a change of user always gets a fresh fetch.
      if ((newVal && !oldVal) || (!newVal && oldVal)) {
        this.lastServerFetch = 0
        this.lastLocalFetch = 0
      }
      if ((newVal && !oldVal) || (!newVal && oldVal)) {
        console.log(`[categories] user changed so fetching categories`)
        this.fetchCategories()
      }
    }
  },
  computed: {
    user() {
      return this.$store.state.user.user
    },
    networkConnected() {
      return this.$store.state.networkConnected
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    currentLibraryMediaType() {
      return this.$store.getters['libraries/getCurrentLibraryMediaType']
    },
    currentLibraryIsPodcast() {
      return this.currentLibraryMediaType === 'podcast'
    },
    altViewEnabled() {
      return this.$store.getters['getAltViewEnabled']
    },
    attemptingConnection() {
      return this.$store.state.attemptingConnection
    },
    nhThemeActive() {
      return this.$store.state.nhThemeActive
    },
    nhSettings() {
      return this.$store.state.nhSettings
    },
    // NH source: enhancements.js manageRecentSeries() gate (line 1832) — shown
    // whenever the custom shelf is enabled and not stock-series/explicitly hidden.
    showRecentSeriesShelf() {
      return this.nhThemeActive && !this.currentLibraryIsPodcast && this.nhSettings.showCustomRecentSeries && this.nhSettings.customSeriesCards !== false && !this.nhSettings.hideHomeRecentSeries
    },
    username() {
      return this.$store.state.user.user?.username || ''
    },
    greetingLine() {
      const hour = new Date().getHours()
      const time = hour < 12 ? this.$strings.LabelGoodMorning : hour < 17 ? this.$strings.LabelGoodAfternoon : this.$strings.LabelGoodEvening
      const day = new Intl.DateTimeFormat(this.$languageCodes.current, { weekday: 'long' }).format(new Date())
      return `${day} · ${time}`
    },
    displayShelves() {
      if (!this.nhThemeActive) return this.shelves

      // NH source: enhancements.js continueReadingMode — 'combine' folds the
      // continue-listening AND continue-reading (ebooks) shelves into the hero
      // carousel (default; enhancements.js:2604-2636 explicitly concats both),
      // 'separate' keeps them as their own shelves, 'hidden' drops both entirely
      // (enhancements.js:2606, the continue-reading hide check runs unconditionally,
      // not just in combine mode).
      let list = this.nhSettings.continueReadingMode === 'separate' ? this.shelves : this.shelves.filter((s) => s.id !== 'continue-listening' && s.id !== 'continue-reading')

      // NH source: enhancements.js applySettings() shelf title matching (lines 204-210).
      // NH itself matches primarily by a stable shelf id, only falling back to
      // English/Polish title-substring guessing when no id match exists (its comment:
      // "the id is the same string in every language"). getShelfOrderKey() below does
      // the equivalent for us via shelf.labelStringKey (ABS's own locale-independent
      // string key), which is more reliable than an id lookup since it's guaranteed
      // present on every stock home shelf, not just a subset.
      // Recent Series: hidden whenever hideHomeRecentSeries is set, OR whenever the
      // synthetic expanded shelf is showing in its place (showCustomRecentSeries &&
      // customSeriesCards !== false) — same combined condition as source, so the
      // native and custom shelves never both render at once.
      const s = this.nhSettings
      const hideRecentSeries = s.hideHomeRecentSeries || (s.showCustomRecentSeries && s.customSeriesCards !== false)
      list = list.filter((shelf) => {
        const key = this.getShelfOrderKey(shelf)
        if (s.hideHomeRecentlyAdded && key === 'recently-added') return false
        if (hideRecentSeries && key === 'recent-series') return false
        if (s.hideHomeContinueSeries && key === 'continue-series') return false
        if (s.hideHomeListenAgain && key === 'listen-again') return false
        if (s.hideHomeDiscover && key === 'discover') return false
        if (s.hideHomeNewAuthors && key === 'new-authors') return false
        return true
      })

      // NH source: enhancements.js homeOrder (line 68) — reorders the known
      // home sections; any shelf not in homeOrder (or not a recognized
      // section, e.g. a genre shelf) keeps its original relative position,
      // appended after the ordered ones (stable sort, order.indexOf === -1 -> Infinity).
      const order = Array.isArray(s.homeOrder) ? s.homeOrder : []
      if (order.length) {
        list = list
          .map((shelf, i) => ({ shelf, i, key: this.getShelfOrderKey(shelf) }))
          .sort((a, b) => {
            const ai = a.key ? order.indexOf(a.key) : -1
            const bi = b.key ? order.indexOf(b.key) : -1
            const av = ai === -1 ? Infinity : ai
            const bv = bi === -1 ? Infinity : bi
            if (av !== bv) return av - bv
            return a.i - b.i
          })
          .map((x) => x.shelf)
      }

      return list
    },
    continueListeningItems() {
      if (this.nhThemeActive && this.nhSettings.continueReadingMode !== 'combine') return []
      const listeningShelf = this.shelves.find((s) => s.id === 'continue-listening')
      const readingShelf = this.shelves.find((s) => s.id === 'continue-reading')
      const combined = [...(listeningShelf?.entities || []), ...(readingShelf?.entities || [])]
      // NH source: enhancements.js:2637 — combined cards capped at 10.
      return combined.slice(0, 10)
    }
  },
  methods: {
    // The hero carousel already made the real API call (remove-from-continue-
    // listening or a full progress reset) — this just keeps the shelf data
    // that continueListeningItems is computed from in step with the server,
    // same as NH's own nhHeroDropped/localStorage-cache-invalidation pattern.
    onHeroSlideRemoved(itemId) {
      this.shelves = this.shelves.map((shelf) => {
        if (shelf.id !== 'continue-listening' && shelf.id !== 'continue-reading') return shelf
        return { ...shelf, entities: shelf.entities.filter((e) => e.id !== itemId) }
      })
    },
    getShelfLabel(shelf) {
      if (shelf.labelStringKey && this.$strings[shelf.labelStringKey]) return this.$strings[shelf.labelStringKey]
      return shelf.label
    },
    // Stable keys for the reorderable home sections, used by both the
    // hide-toggles and the reorder-sort above, plus 'continue-listening' by id.
    // Matched primarily by shelf.labelStringKey — ABS's own locale-independent
    // string key for stock home shelves — so hide/reorder keep working on a
    // non-English server instead of silently matching nothing. Falls back to
    // English title-substring matching only when labelStringKey is missing or
    // unrecognized (a custom/genre shelf, or an older server). Returns null for
    // anything still unrecognized, which keeps its original position in displayShelves.
    getShelfOrderKey(shelf) {
      if (shelf.id === 'continue-listening') return 'continue-listening'
      const keyByStringKey = {
        LabelRecentlyAdded: 'recently-added',
        LabelRecentSeries: 'recent-series',
        LabelContinueSeries: 'continue-series',
        LabelListenAgain: 'listen-again',
        LabelDiscover: 'discover',
        LabelNewestAuthors: 'new-authors'
      }[shelf.labelStringKey]
      if (keyByStringKey) return keyByStringKey
      const title = (this.getShelfLabel(shelf) || '').toLowerCase()
      if (title.includes('recently added')) return 'recently-added'
      if (title.includes('recent series')) return 'recent-series'
      if (title.includes('continue series')) return 'continue-series'
      if (title.includes('listen again')) return 'listen-again'
      if (title.includes('discover')) return 'discover'
      if (title.includes('authors')) return 'new-authors'
      return null
    },
    getLocalMediaItemCategories() {
      const localMedia = this.localLibraryItems
      if (!localMedia?.length) return []

      const categories = []
      const books = []
      const podcasts = []
      const booksContinueListening = []
      const podcastEpisodesContinueListening = []
      localMedia.forEach((item) => {
        if (item.mediaType == 'book') {
          item.progress = this.$store.getters['globals/getLocalMediaProgressById'](item.id)
          if (item.progress && !item.progress.isFinished && item.progress.progress > 0) booksContinueListening.push(item)
          books.push(item)
        } else if (item.mediaType == 'podcast') {
          const podcastEpisodeItemCloner = { ...item }
          item.media.episodes = item.media.episodes.map((ep) => {
            ep.progress = this.$store.getters['globals/getLocalMediaProgressById'](item.id, ep.id)
            if (ep.progress && !ep.progress.isFinished && ep.progress.progress > 0) {
              podcastEpisodesContinueListening.push({
                ...podcastEpisodeItemCloner,
                recentEpisode: ep
              })
            }
            return ep
          })
          podcasts.push(item)
        }
      })

      // Local continue listening shelves, only shown offline
      if (booksContinueListening.length) {
        categories.push({
          id: 'local-books-continue',
          label: this.$strings.LabelContinueBooks,
          type: 'book',
          localOnly: true,
          entities: booksContinueListening.sort((a, b) => {
            if (a.progress && b.progress) {
              return b.progress.lastUpdate > a.progress.lastUpdate ? 1 : -1
            }
            return 0
          })
        })
      }
      if (podcastEpisodesContinueListening.length) {
        categories.push({
          id: 'local-episodes-continue',
          label: this.$strings.LabelContinueEpisodes,
          type: 'episode',
          localOnly: true,
          entities: podcastEpisodesContinueListening.sort((a, b) => {
            if (a.recentEpisode.progress && b.recentEpisode.progress) {
              return b.recentEpisode.progress.lastUpdate > a.recentEpisode.progress.lastUpdate ? 1 : -1
            }
            return 0
          })
        })
      }

      // Local books and local podcast shelves
      if (books.length) {
        categories.push({
          id: 'local-books',
          label: this.$strings.LabelLocalBooks,
          type: 'book',
          entities: books.sort((a, b) => {
            if (a.progress && a.progress.isFinished) return 1
            else if (b.progress && b.progress.isFinished) return -1
            else if (a.progress && b.progress) {
              return b.progress.lastUpdate > a.progress.lastUpdate ? 1 : -1
            }
            return 0
          })
        })
      }
      if (podcasts.length) {
        categories.push({
          id: 'local-podcasts',
          label: this.$strings.LabelLocalPodcasts,
          type: 'podcast',
          entities: podcasts
        })
      }

      return categories
    },
    getMemoryShelvesKey() {
      const userId = this.$store.state.user.user?.id
      const libraryId = this.$store.state.libraries.currentLibraryId
      if (!userId || !libraryId) return null
      return `${this.$store.getters['user/getServerConnectionConfigId']}:${userId}:${libraryId}`
    },
    async fetchCategories() {
      try {
        await this.loadCategories()
      } finally {
        this.refreshingInPlace = false
      }
    },
    async loadCategories() {
      console.log(`[categories] fetchCategories networkConnected=${this.networkConnected}, lastServerFetch=${this.lastServerFetch}, lastLocalFetch=${this.lastLocalFetch}`)

      // TODO: Find a better way to keep the shelf up-to-date with local vs server library because this is a disaster
      const isConnectedToServerWithInternet = this.user && this.currentLibraryId && this.networkConnected
      // True whenever there's a logged-in server session at all — live or not.
      // Used below to show cached shelves immediately even with no internet,
      // instead of only ever doing that once a live fetch has also succeeded.
      const hasServerSession = this.user && this.currentLibraryId
      if (isConnectedToServerWithInternet) {
        if (this.lastServerFetch && Date.now() - this.lastServerFetch < 5000 && this.lastServerFetchLibraryId == this.currentLibraryId) {
          console.log(`[categories] fetchCategories server fetch was ${Date.now() - this.lastServerFetch}ms ago so not doing it.`)
          return
        } else {
          console.log(`[categories] fetchCategories fetching from server. Last was ${this.lastServerFetch ? Date.now() - this.lastServerFetch + 'ms' : 'Never'} ago. lastServerFetchLibraryId=${this.lastServerFetchLibraryId} and currentLibraryId=${this.currentLibraryId}`)
          this.lastServerFetchLibraryId = this.currentLibraryId
          this.lastServerFetch = Date.now()
          this.lastLocalFetch = 0
        }
      } else {
        if (this.lastLocalFetch && Date.now() - this.lastLocalFetch < 5000) {
          console.log(`[categories] fetchCategories local fetch was ${Date.now() - this.lastLocalFetch}ms ago so not doing it.`)
          return
        } else {
          console.log(`[categories] fetchCategories fetching from local. Last was ${this.lastLocalFetch ? Date.now() - this.lastLocalFetch + 'ms' : 'Never'} ago`)
          this.lastServerFetchLibraryId = null
          this.lastServerFetch = 0
          this.lastLocalFetch = Date.now()
        }
      }

      this.isLoading = true

      // Shelves already on screen while the server is reachable: leave them up and swap in the fresh ones
      // when they arrive. Every refetch used to reset them to the local shelves first, which emptied the
      // home carousel (its slides come from these shelves) for a moment: the whole carousel vanished, came
      // back and jumped to the first slide. Network status changes trigger a refetch, so that happened at
      // random times.
      // Also while the connection is still being set up (no user or library yet, e.g. at startup)
      // Asked again after each await below, not once at the start: opening and closing the app starts several of
      // these fetches at once, and a slower one used to overwrite the shelves a faster one had just filled in
      // with an empty list, leaving the page on "Bookshelf empty" with no carousel
      const keepShelvesShowing = () => this.shelves.length > 0 && (isConnectedToServerWithInternet || !this.user || !this.currentLibraryId)

      // Set local library items first
      this.localLibraryItems = await this.$db.getLocalLibraryItems()
      const localCategories = this.getLocalMediaItemCategories()
      if (!keepShelvesShowing()) {
        this.shelvesLibraryId = null
        this.shelves = localCategories
      }
      console.log('[categories] Local shelves set', this.shelves.length, this.lastLocalFetch)

      // Show last time's personalized shelves (Continue Series, Recently Added,
      // etc.) immediately whenever there's a server session at all — live or
      // not — instead of only ever doing this once a live fetch has also
      // succeeded. Previously gated behind isConnectedToServerWithInternet,
      // so offline always showed nothing here no matter what was cached.
      let cachedCategories = null
      if (hasServerSession) {
        cachedCategories = await this.$localStore.getPersonalizedShelvesCache(this.currentLibraryId)
        if (cachedCategories?.length && !keepShelvesShowing()) {
          this.shelvesLibraryId = this.currentLibraryId
          this.shelves = cachedCategories.map((cat) => {
            if (cat.type == 'book' || cat.type == 'podcast' || cat.type == 'episode') {
              cat.entities = cat.entities.map((entity) => {
                const localLibraryItem = this.localLibraryItems.find((lli) => lli.libraryItemId == entity.id)
                if (localLibraryItem) entity.localLibraryItem = localLibraryItem
                return entity
              })
            }
            return cat
          })
          const cachedLocalShelves = localCategories.filter((cat) => cat.type === this.currentLibraryMediaType && !cat.localOnly)
          this.shelves.push(...cachedLocalShelves)
        }
      }

      if (isConnectedToServerWithInternet) {
        const categories = await this.$nativeHttp.get(`/api/libraries/${this.currentLibraryId}/personalized?minified=1&include=rssfeed,numEpisodesIncomplete`, { connectTimeout: 10000 }).catch((error) => {
          console.error('[categories] Failed to fetch categories', error)
          return []
        })
        if (!categories.length) {
          // Failed to load categories so use local shelves
          console.warn(`[categories] Failed to get server categories so using local categories`)
          this.lastServerFetch = 0
          this.lastLocalFetch = Date.now()
          this.isLoading = false
          console.log('[categories] Local shelves set from failure', this.shelves.length, this.lastLocalFetch)
          return
        }

        const freshShelves = categories.map((cat) => {
          if (cat.type == 'book' || cat.type == 'podcast' || cat.type == 'episode') {
            // Map localLibraryItem to entities
            cat.entities = cat.entities.map((entity) => {
              const localLibraryItem = this.localLibraryItems.find((lli) => {
                return lli.libraryItemId == entity.id
              })
              if (localLibraryItem) {
                entity.localLibraryItem = localLibraryItem
              }
              return entity
            })
          }
          return cat
        })

        // A shelf missing from THIS response (e.g. Continue Series, whose real
        // membership criteria on the server can legitimately be unmet moment to
        // moment) doesn't mean "gone" — carry forward whatever we last actually
        // had for it instead of letting it disappear, until a future response
        // actually replaces it with something fresh.
        const freshKeys = new Set(freshShelves.map((s) => this.getShelfOrderKey(s)).filter(Boolean))
        const carriedOverShelves = (cachedCategories || this.shelves).filter((s) => {
          const key = this.getShelfOrderKey(s)
          return key && !freshKeys.has(key)
        })
        this.shelvesLibraryId = this.currentLibraryId
        this.shelves = [...freshShelves, ...carriedOverShelves]
        this.$localStore.setPersonalizedShelvesCache(this.currentLibraryId, this.shelves)

        // Only add the local shelf with the same media type
        const localShelves = localCategories.filter((cat) => cat.type === this.currentLibraryMediaType && !cat.localOnly)
        this.shelves.push(...localShelves)
        lastShelves = { key: this.getMemoryShelvesKey(), shelves: this.shelves }
        console.log('[categories] Server shelves set', this.shelves.length, this.lastServerFetch)
      }

      this.isLoading = false
    },
    libraryChanged() {
      if (this.currentLibraryId) {
        // Another library's shelves must not stay up while the new ones load. The layout also fires this event
        // once the connection is up at startup, with the same library: clearing then blanked the whole page
        // for about a second after it had shown from the stored copy.
        if (this.shelvesLibraryId && this.shelvesLibraryId !== this.currentLibraryId) this.shelves = []
        console.log(`[categories] libraryChanged so fetching categories`)
        this.fetchCategories()
      }
    },
    initListeners() {
      this.$eventBus.$on('library-changed', this.libraryChanged)
    },
    removeListeners() {
      this.$eventBus.$off('library-changed', this.libraryChanged)
    }
  },
  created() {
    // Plain property, not reactive data: which library the shelves on screen belong to
    this.shelvesLibraryId = this.shelves.length ? this.currentLibraryId : null
  },
  async mounted() {
    if (this.$route.query.error) {
      this.$toast.error(this.$route.query.error)
    }

    this.initListeners()
    await this.$store.dispatch('globals/loadLocalMediaProgress')
    console.log(`[categories] mounted so fetching categories`)
    this.fetchCategories()
  },
  beforeDestroy() {
    clearTimeout(this.offlineTimer)
    this.removeListeners()
  }
}
</script>

<style>
/* Background refresh strip: floats over the top of the page, so showing and hiding it never moves the content */
.nh-refresh-strip {
  height: 16px;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  overflow: hidden;
}
.nh-refresh-strip p {
  font-size: 11px;
  line-height: 16px;
}
.nh-refresh-strip .la-ball-spin-clockwise {
  width: 11px;
  height: 11px;
}
.nh-refresh-strip .la-ball-spin-clockwise > div {
  width: 3px;
  height: 3px;
  margin-top: -1.5px;
  margin-left: -1.5px;
}
.nh-refresh-line {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 2px;
  width: 35%;
  background: var(--nh-amber, #d4a24a);
  animation: nh-refresh-slide 1.1s ease-in-out infinite;
}
@keyframes nh-refresh-slide {
  0% {
    transform: translateX(-100%);
  }
  100% {
    transform: translateX(300%);
  }
}
.nh-refresh-enter-active,
.nh-refresh-leave-active {
  transition: opacity 0.25s;
}
.nh-refresh-enter,
.nh-refresh-leave-to {
  opacity: 0;
}
</style>
