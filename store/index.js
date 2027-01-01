import { Network } from '@capacitor/network'
import { AbsDatabase } from '@/plugins/capacitor'
import { AbsAudioPlayer } from '@/plugins/capacitor'
import { PlayMethod } from '@/plugins/constants'
import { AbsWidgetUpdater } from '@/plugins/capacitor/AbsWidgetUpdater'

// NanoHive customization settings — ported from nanohive-abs-theme/theme/enhancements.js
// defaultSettings (lines 27-53). Fields with no destination in this mobile app
// (appName/showLogoText — no app-name text element in Appbar) are intentionally
// left out rather than added as no-op controls. hideRailNarrators used to be in
// that excluded list too (no Narrators page existed) — added for real once the
// Narrator card page was built (pages/bookshelf/narrators.vue).
export const NH_SETTINGS_DEFAULTS = {
  accentColor: '#e0c27a',
  baseTheme: 'warm',
  mainFont: 'Merriweather',
  fontScale: 1.0,
  // Extra multiplier applied on top of fontScale, for the hamburger drawer's
  // nav-item text only — lets it be tuned independently since it's often
  // the tightest-fitting text in the app (long labels in a narrow drawer).
  drawerFontScale: 1.0,
  // Output of the NH UI Glass Effect Tuner (hamburger menu). nhGlassEffect is
  // whichever snapshot (a slot, most recently) is currently active — restored
  // on next launch. nhGlassEffectSlots holds up to 3 independently named
  // snapshots so a user can A/B between saved looks by tapping between them.
  // Both null/empty means nothing's been saved yet — DevPanel.vue's own
  // hardcoded CONTROLS/panelState defaults apply instead. Snapshot shape:
  // { cssVars: { '--nh-cine-blur': 12, ... }, panel: { bgOpacity, scrimOpacity, blur } }.
  // Tuner adjustments preview live via direct CSS var writes regardless of
  // these settings; they only decide what survives an app restart.
  nhGlassEffect: null,
  nhGlassEffectSlots: { slot1: null, slot2: null, slot3: null },
  carouselTiming: 15,
  logoUrl: '',
  // Off by default: when on, the app bar uses the server admin's current logo
  // (nhServerConfig.logoUrl, from the public GET /_nh/server-config.json every
  // user already fetches) instead of this device's own logoUrl above — lets a
  // user opt into "whatever the server has" without losing their own pick.
  useServerLogo: false,
  colorizeLogo: false,
  // App-side-only fallback for a non-admin's own profile photo: NH's real avatar
  // write endpoint is hard admin-gated at the server (nginx auth_request), so a
  // non-admin's pick can never actually reach the shared /_nh/user-avatars/ slot
  // — it only ever shows up in this device's own app, never to other users.
  localAvatarDataUrl: null,
  customSeriesCards: true,
  showHeroCarousel: true,
  continueReadingMode: 'combine', // 'combine' | 'separate' | 'hidden'
  hideRailSeries: false,
  hideRailCollections: false,
  hideRailAuthors: false,
  hideRailNarrators: false,
  hideRailStats: false,
  hideHomeRecentlyAdded: false,
  hideHomeContinueSeries: false,
  hideHomeListenAgain: false,
  hideHomeDiscover: false,
  hideHomeNewAuthors: false,
  hideHomeRecentSeries: false,
  showCustomRecentSeries: true,
  recentSeriesCount: 12,
  // NH source uses a muted gray (--nh-muted-2) for the home greeting label
  // ("FRIDAY - GOOD EVENING"); default true keeps it on the accent color
  // instead, matching the app's existing look before this toggle was added.
  greetingUsesAccent: true,
  // Finished-book checkmark badge (shelf cards + item page). Off by default —
  // NH's real badge color is fixed regardless of accent, kept that way here so
  // a finished book stays instantly identifiable no matter the accent color;
  // this toggle lets users opt into tying it to their accent color instead.
  finishedBadgeUsesAccent: false,
  // NH source: enhancements.js autoplaySeries (line 66). Off by default —
  // it decides what your speakers do next, so opt-in only.
  autoplaySeries: false,
  // NH source: enhancements.js finishedTools (line 67, "recently finished" +
  // "almost done" cards in your stats), same default true, its own panel
  // toggle — a correct 1:1 port, not novel work as an earlier version of
  // this comment claimed.
  showFinishedBookTools: true,
  // NH's cross-library search (2.0's "search every library at once") has no
  // corresponding NH setting either — added here since our default search
  // scope (current library only) predates this feature.
  crossLibrarySearch: true,
  // NH source: enhancements.js homeOrder (line 68) — empty array = default
  // (unmodified) order. Array of home-section keys in display order.
  homeOrder: [],
  // NH source: nhBookSitesSelected() (enhancements.js:3160-3164) — null/undefined
  // means "not customized yet", resolved to nhBookSitesDefault()'s language-based
  // pick at render time (see interface/engine/lookup.js). An explicit [] is a valid choice
  // (show none), same distinction NH's own source makes.
  bookSites: null,
  // NH source: nhSettings.familyStats (enhancements.js:9557, A5 opt-in shared
  // listening summaries). Off by default — opting in posts a rounded summary of
  // your own /api/me/listening-stats to the NH backend every ~6h so non-admins
  // can see a shared ranking without anyone handing out admin rights.
  familyStats: false,
  // NH source: defaultSettings.showRatings/showCardRatings (enhancements.js:69-70),
  // starStep (drives nhStarStep()), ratingLibs (per-library override, enhancements.js:74).
  // Community ratings talk to a NanoHive server's own /_nh/api/ratings — present only
  // if the configured ABS server also runs behind NH's reverse proxy. Absent entirely
  // on a stock ABS server: every ratings call fails (404/network error) and the whole
  // feature hides itself, same graceful-degrade behavior as NH's own client.
  showRatings: true,
  showCardRatings: true,
  starStep: 0.5,
  ratingLibs: {},
  // NH source: nhRfHome() gate (enhancements.js:10774-10780) — "Rate what you
  // finished" home shelf. Own toggle, default on like NH's; also requires
  // ratings to be on for the current library (see ratingsOnFor in interface/engine/ratings.js).
  showRateFinished: true,
  // NH source: manageCinematic() cinematicBg off-switch (enhancements.js:3004).
  // Full kill-switch for the cinematic blurred-cover background (layouts/default.vue's
  // nhCinematicMode/#nh-home-bg) — does not affect the separate always-on ambient
  // gradient wash (#nh-ambient-bg), which NH's own source doesn't gate on this setting.
  cinematicBg: true,
  // Whether the features that need a NanoHive server (ratings, reports, family stats, avatar uploads, server
  // art and logo) are shown. 'auto' hides them when the server turns out to have no NanoHive backend, 'show'
  // always shows them, 'hide' always hides them. Local theming never depends on this.
  nhServerMode: 'auto'
}

// NH source: NH_LOCKS (enhancements.js:133) — lock KEY NAMES kept identical to
// NH's own (server-config.json may be shared with a real NanoHive admin panel),
// but lockGlobalSearch maps to our own crossLibrarySearch setting, not NH's
// globalSearch — this app's cross-library search predates and doesn't share a
// name with NH's own feature (see store/index.js's crossLibrarySearch comment).
export const NH_LOCKS = { lockRatings: 'showRatings', lockCardRatings: 'showCardRatings', lockGlobalSearch: 'crossLibrarySearch', lockHeroCarousel: 'showHeroCarousel' }

export const state = () => ({
  deviceData: null,
  currentPlaybackSession: null,
  playerIsPlaying: false,
  playerIsFullscreen: false,
  playerIsStartingPlayback: false, // When pressing play before native play response
  playerStartingPlaybackMediaId: null,
  isCasting: false,
  isCastAvailable: false,
  attemptingConnection: false,
  cfSessionExpired: false, // the Cloudflare login needs renewing (top-bar shield turns red)
  socketConnected: false,
  networkConnected: false,
  networkConnectionType: null,
  isNetworkUnmetered: true,
  isFirstLoad: true,
  isFirstAudioLoad: true,
  selectedLibraryItem: null,
  showReader: false,
  ereaderKeepProgress: false,
  ereaderFileId: null,
  showSideDrawer: false,
  nhThemeActive: true,
  nhHomeCoverUrl: null,
  nhSettings: { ...NH_SETTINGS_DEFAULTS },
  // Shared cache for card-badge ratings (LazyBookCard/LazySeriesCard/search rows) —
  // one bulk GET /_nh/api/ratings covers every card instead of one fetch each,
  // same as NH source's nhRs. { <itemId or 'series:<id>'>: { <userId>: {stars,review,ts,user} } }.
  nhRatingsBulk: null,
  nhRatingsBulkAt: 0,
  // Set once several consecutive bulk-ratings fetches have failed — stops every
  // card badge from retrying pointlessly, mirroring NH source's nhRs.dead.
  // (Per-item widget failures are scoped to that widget instance instead,
  // matching nhRt.dead — see RatingsWidget.vue.) Greptile-found bug: this used
  // to be permanent for the rest of the session with no way back — a single
  // brief network blip early on could disable ratings everywhere until an app
  // restart. nhRatingsRetryAt bounds it to an expiring backoff instead.
  nhRatingsDead: false,
  nhRatingsBulkFails: 0,
  nhRatingsRetryAt: 0,
  // NH source: nhColArtMap (enhancements.js:7550) — admin-set custom icon/tint
  // overrides, keyed by collection id. null = not loaded yet, {} = loaded/empty.
  nhCollectionArt: null,
  // NH source: nhSc (enhancements.js:4247-4263) — combined series-meta payload:
  // custom series covers, custom series descriptions (existence only — the text
  // itself is a separate per-series fetch, see nhSeriesDescText below), and user
  // avatar file extensions. null = not loaded yet.
  nhSeriesCovers: null,
  nhSeriesDescs: null,
  nhAvatars: null,
  // Per-series custom description TEXT cache, populated lazily (SeriesHeader.vue).
  nhSeriesDescText: {},
  // NH source: uiServerSettings / NH_LOCKS (enhancements.js:80-136) — admin-set
  // server-wide defaults + feature kill-switches, from GET /_nh/server-config.json.
  // null = not loaded yet. Kill-switches (nhServerLocks) are applied live on top
  // of whatever the user has locally, not persisted into their own saved
  // settings, so a lock lifting later restores their original preference.
  nhServerConfig: null,
  // Whether the current server has a NanoHive backend: null = not known yet, 'present' or 'absent'.
  // Set from the answer to GET /_nh/server-config.json (a 404 means absent); anything else leaves it unknown.
  nhBackend: null,
  nhServerLocks: {},
  // The user's own value for every setting an admin lock is currently forcing off. The forced
  // false lives only in nhSettings; saving writes these instead, so lifting the lock restores
  // what the user really had.
  nhLockedOriginals: {},
  // Don't retry a failed series-meta fetch before this time
  nhSeriesMetaRetryAt: 0,
  // Bumped whenever the NanoHive caches are reset (server change or logout); a reply to a request
  // made before the reset belongs to the old server and is ignored
  nhCacheEpoch: 0,
  isNetworkListenerInit: false,
  serverSettings: null,
  lastBookshelfScrollData: {},
  lastItemScrollData: {}
})

export const getters = {
  // Whether features that need a NanoHive server should be shown. Unknown counts as on, so a slow or
  // offline start never hides anything; only a definite "no backend" answer does.
  nhServerFeaturesOn: (state) => {
    const mode = state.nhSettings.nhServerMode
    if (mode === 'show') return true
    if (mode === 'hide') return false
    return state.nhBackend !== 'absent'
  },
  getCurrentPlaybackSessionId: (state) => {
    return state.currentPlaybackSession?.id || null
  },
  getIsPlayerOpen: (state) => {
    return !!state.currentPlaybackSession
  },
  getIsCurrentSessionLocal: (state) => {
    return state.currentPlaybackSession?.playMethod == PlayMethod.LOCAL
  },
  getIsMediaStreaming: (state) => (libraryItemId, episodeId) => {
    if (!state.currentPlaybackSession || !libraryItemId) return false

    // Check using local library item id and local episode id
    const isLocalLibraryItemId = libraryItemId.startsWith('local_')
    if (isLocalLibraryItemId) {
      if (state.currentPlaybackSession.localLibraryItem?.id !== libraryItemId) {
        return false
      }
      if (!episodeId) return true
      return state.currentPlaybackSession.localEpisodeId === episodeId
    }

    if (state.currentPlaybackSession.libraryItemId !== libraryItemId) {
      return false
    }
    if (!episodeId) return true
    return state.currentPlaybackSession.episodeId === episodeId
  },
  getServerSetting: (state) => (key) => {
    if (!state.serverSettings) return null
    return state.serverSettings[key]
  },
  getJumpForwardTime: (state) => {
    if (!state.deviceData?.deviceSettings) return 10
    return state.deviceData.deviceSettings.jumpForwardTime || 10
  },
  getJumpBackwardsTime: (state) => {
    if (!state.deviceData?.deviceSettings) return 10
    return state.deviceData.deviceSettings.jumpBackwardsTime || 10
  },
  getAltViewEnabled: (state) => {
    if (!state.deviceData?.deviceSettings) return true
    return state.deviceData.deviceSettings.enableAltView
  },
  getOrientationLockSetting: (state) => {
    return state.deviceData?.deviceSettings?.lockOrientation
  },
  getCanDownloadUsingCellular: (state) => {
    if (!state.deviceData?.deviceSettings?.downloadUsingCellular) return 'ALWAYS'
    return state.deviceData.deviceSettings.downloadUsingCellular || 'ALWAYS'
  },
  getCanStreamingUsingCellular: (state) => {
    if (!state.deviceData?.deviceSettings?.streamingUsingCellular) return 'ALWAYS'
    return state.deviceData.deviceSettings.streamingUsingCellular || 'ALWAYS'
  },
  /**
   * Old server versions require a token for images
   *
   * @param {*} state
   * @returns {boolean} True if server version is less than 2.17
   */
  getDoesServerImagesRequireToken: (state) => {
    const serverVersion = state.serverSettings?.version
    if (!serverVersion) return false
    const versionParts = serverVersion.split('.')
    const majorVersion = parseInt(versionParts[0])
    const minorVersion = parseInt(versionParts[1])
    return majorVersion < 2 || (majorVersion == 2 && minorVersion < 17)
  }
}

export const actions = {
  // Loads this user's saved NanoHive settings (per user, see localStore.nhSettingsKey) and applies
  // them: boot, and again whenever a different user signs in.
  async loadNhSettings({ commit, dispatch }) {
    const settings = await this.$localStore.getNhSettings()
    commit('setNhSettings', settings || {})
    // The widget reads one fixed key, so a different user's saved look has to be written to it when
    // their settings load, not only when they next save
    if (await this.$localStore.writeNhWidgetKey(settings || {})) AbsWidgetUpdater.refresh().catch(() => {})
    // On unless the user explicitly turned it off
    await dispatch('setNhThemeEnabled', settings?.active !== false)
    return settings
  },
  // Turns the NanoHive theme on or off and puts the right stock theme back when it goes off
  async setNhThemeEnabled({ commit }, active) {
    commit('setNhThemeActive', active)
    if (active) {
      document.documentElement.dataset.theme = 'nanohive'
      return
    }
    const previousTheme = await this.$localStore.getTheme()
    if (previousTheme) document.documentElement.dataset.theme = previousTheme
    else delete document.documentElement.dataset.theme
  },
  // The one way to persist NanoHive settings. Merges the in-memory settings over the saved ones,
  // but writes the user's own values for anything an admin lock is forcing off.
  async saveNhSettings({ state }) {
    const saved = (await this.$localStore.getNhSettings()) || {}
    const merged = { ...saved, ...state.nhSettings, ...state.nhLockedOriginals, active: state.nhThemeActive }
    await this.$localStore.setNhSettings(merged)
    // The home-screen widget only redrew when the opacity slider moved, so a new accent colour or
    // base theme showed up at the next play/pause. Redraw it when any of its three values changed,
    // or the theme, which can have its own colors for it.
    const widgetLook = (s) => `${s.interface || ''}|${s.accentColor}|${s.baseTheme}|${s.nhGlassEffect?.cssVars?.['--nh-widget-opacity']}`
    if (widgetLook(saved) !== widgetLook(merged)) {
      AbsWidgetUpdater.refresh().catch(() => {})
    }
  },
  // Listen for network connection
  // Initialises the Capacitor Network listener and the AbsAudioPlayer metered-network listener.
  async setupNetworkListener({ state, commit }) {
    if (state.isNetworkListenerInit) return
    commit('setNetworkListenerInit', true)

    const status = await Network.getStatus()
    console.log('Network status', status)
    commit('setNetworkStatus', status)

    Network.addListener('networkStatusChange', (status) => {
      console.log('Network status changed', status.connected, status.connectionType)
      commit('setNetworkStatus', status)
      // Re-probe LAN vs remote endpoint when Wi-Fi connects so routing switches dynamically
      // without requiring an app restart or manual reconnect. Skip when there's no server
      // connection to resolve against — a null serverConnectionConfig still reaches the
      // Kotlin side and resets effectiveAddress to "", harmless but wasteful on every
      // Wi-Fi connect while logged out (Greptile, PR #4).
      if (status.connected && status.connectionType === 'wifi' && state.user.serverConnectionConfig) {
        AbsDatabase.resolveEndpoint().catch((err) => {
          console.warn('[store] resolveEndpoint failed on Wi-Fi connect', err)
        })
      }
    })

    AbsAudioPlayer.addListener('onNetworkMeteredChanged', (payload) => {
      const isUnmetered = payload.value
      console.log('On network metered changed', isUnmetered)
      commit('setIsNetworkUnmetered', isUnmetered)
    })
  }
}

export const mutations = {
  setDeviceData(state, deviceData) {
    state.deviceData = deviceData
  },
  setLastBookshelfScrollData(state, { scrollTop, path, name }) {
    state.lastBookshelfScrollData[name] = { scrollTop, path }
  },
  setLastItemScrollData(state, data) {
    state.lastItemScrollData = data
  },
  setPlaybackSession(state, playbackSession) {
    state.currentPlaybackSession = playbackSession

    state.isCasting = playbackSession?.mediaPlayer === 'cast-player'
  },
  setMediaPlayer(state, mediaPlayer) {
    state.isCasting = mediaPlayer === 'cast-player'
  },
  setCastAvailable(state, available) {
    state.isCastAvailable = available
  },
  setAttemptingConnection(state, val) {
    state.attemptingConnection = val
  },
  setCfSessionExpired(state, val) {
    state.cfSessionExpired = !!val
  },
  setPlayerPlaying(state, val) {
    state.playerIsPlaying = val
  },
  setPlayerFullscreen(state, val) {
    state.playerIsFullscreen = val
  },
  setPlayerIsStartingPlayback(state, mediaId) {
    state.playerStartingPlaybackMediaId = mediaId
    state.playerIsStartingPlayback = true
  },
  setPlayerDoneStartingPlayback(state) {
    state.playerStartingPlaybackMediaId = null
    state.playerIsStartingPlayback = false
  },
  setNhHomeCoverUrl(state, val) {
    state.nhHomeCoverUrl = val
  },
  // Settings loaded from storage. Server locks that are already known are forced on top, and the
  // loaded values are kept so they can be saved and restored.
  setNhSettings(state, settings) {
    const loaded = { ...NH_SETTINGS_DEFAULTS, ...settings }
    const originals = {}
    const forced = { ...loaded }
    Object.keys(state.nhServerLocks).forEach((lk) => {
      const key = NH_LOCKS[lk]
      if (!key) return
      originals[key] = loaded[key]
      forced[key] = false
    })
    state.nhLockedOriginals = originals
    state.nhSettings = forced
  },
  setNhSetting(state, { key, value }) {
    // A locked setting stays off; remember what the user picked for when the lock lifts
    if (Object.prototype.hasOwnProperty.call(state.nhLockedOriginals, key)) {
      state.nhLockedOriginals = { ...state.nhLockedOriginals, [key]: value }
      return
    }
    state.nhSettings = { ...state.nhSettings, [key]: value }
  },
  setIsFirstLoad(state, val) {
    state.isFirstLoad = val
  },
  setIsFirstAudioLoad(state, val) {
    state.isFirstAudioLoad = val
  },
  setSocketConnected(state, val) {
    state.socketConnected = val
  },
  setNetworkListenerInit(state, val) {
    state.isNetworkListenerInit = val
  },
  setNetworkStatus(state, val) {
    if (val.connectionType !== 'none') {
      state.networkConnected = true
    } else {
      state.networkConnected = false
    }
    if (this.$platform === 'ios') {
      // Capacitor Network plugin only shows ios device connected if internet access is available.
      // This fix allows iOS users to use local servers without internet access.
      state.networkConnected = true
    }
    state.networkConnectionType = val.connectionType
  },
  setIsNetworkUnmetered(state, val) {
    state.isNetworkUnmetered = val
  },
  showReader(state, { libraryItem, keepProgress, fileId }) {
    state.selectedLibraryItem = libraryItem
    state.ereaderKeepProgress = keepProgress
    state.ereaderFileId = fileId

    state.showReader = true
  },
  setShowReader(state, val) {
    state.showReader = val
  },
  setShowSideDrawer(state, val) {
    state.showSideDrawer = val
  },
  setNhThemeActive(state, val) {
    state.nhThemeActive = val
    // Keep the saved flag in step: every save merges this object, and a stale `active` there
    // used to turn NanoHive back on
    state.nhSettings = { ...state.nhSettings, active: val }
  },
  // Server change or logout: nothing cached from the previous server (or user) applies any more
  resetNhCaches(state) {
    state.nhRatingsBulk = null
    state.nhRatingsBulkAt = 0
    state.nhRatingsDead = false
    state.nhRatingsBulkFails = 0
    state.nhRatingsRetryAt = 0
    state.nhCollectionArt = null
    state.nhSeriesCovers = null
    state.nhSeriesDescs = null
    state.nhAvatars = null
    state.nhSeriesDescText = {}
    state.nhSeriesMetaRetryAt = 0
    state.nhCacheEpoch++
    state.nhServerConfig = null
    state.nhBackend = null
    state.nhServerLocks = {}
    // No locks any more: give the user's own values back
    state.nhSettings = { ...state.nhSettings, ...state.nhLockedOriginals }
    state.nhLockedOriginals = {}
  },
  setNhSeriesMetaRetryAt(state, val) {
    state.nhSeriesMetaRetryAt = val
  },
  setNhRatingsBulk(state, items) {
    state.nhRatingsBulk = items
    state.nhRatingsBulkAt = Date.now()
    state.nhRatingsBulkFails = 0
    state.nhRatingsDead = false
    state.nhRatingsRetryAt = 0
  },
  bumpNhRatingsBulkFails(state) {
    state.nhRatingsBulkFails++
    if (state.nhRatingsBulkFails >= 4) {
      state.nhRatingsDead = true
      // Exponential backoff (30s, 60s, 120s...), capped at 5 minutes, instead
      // of a permanent-for-the-session flag — a real NH-backed server that
      // was just briefly unreachable recovers on its own.
      const backoff = Math.min(300000, 30000 * Math.pow(2, state.nhRatingsBulkFails - 4))
      state.nhRatingsRetryAt = Date.now() + backoff
    }
  },
  setNhCollectionArt(state, map) {
    state.nhCollectionArt = map
  },
  setNhSeriesMeta(state, { covers, descs, avatars }) {
    state.nhSeriesCovers = covers || {}
    state.nhSeriesDescs = descs || {}
    state.nhAvatars = avatars || {}
  },
  setNhSeriesDescText(state, { seriesId, text }) {
    const next = { ...state.nhSeriesDescText }
    if (text === undefined) delete next[seriesId]
    else next[seriesId] = text
    state.nhSeriesDescText = next
  },
  setNhBackend(state, val) {
    state.nhBackend = val
  },
  setNhServerConfig(state, cfg) {
    state.nhServerConfig = cfg || {}
    const locks = {}
    Object.keys(NH_LOCKS).forEach((lk) => {
      if (state.nhServerConfig[lk]) locks[lk] = true
    })
    state.nhServerLocks = locks
    // Live-only override: forces locked settings off in the CURRENT session
    // state. saveNhSettings writes the user's own values (nhLockedOriginals)
    // instead of the forced ones, so lifting the lock later restores
    // whatever the user actually had saved.
    const previous = state.nhLockedOriginals
    const settings = { ...state.nhSettings }
    const originals = {}
    Object.keys(NH_LOCKS).forEach((lk) => {
      const key = NH_LOCKS[lk]
      if (locks[lk]) {
        originals[key] = Object.prototype.hasOwnProperty.call(previous, key) ? previous[key] : settings[key]
        settings[key] = false
      } else if (Object.prototype.hasOwnProperty.call(previous, key)) {
        settings[key] = previous[key] // the lock was lifted
      }
    })
    state.nhLockedOriginals = originals
    state.nhSettings = settings
  },
  // NH source: nh-rating-change listener (enhancements.js:4735-4744) — patch the
  // shared cache in place after a save instead of a full refetch, so every open
  // card badge and widget picks up the change on its next render.
  patchNhRatingsBulkItem(state, { itemKey, ratings }) {
    if (!state.nhRatingsBulk) return
    const next = { ...state.nhRatingsBulk }
    if (ratings && Object.keys(ratings).length) next[itemKey] = ratings
    else delete next[itemKey]
    state.nhRatingsBulk = next
  },
  setNhRatingsDead(state, val) {
    state.nhRatingsDead = val
    // Looks again after a minute; the shared fetch clears the flag if the backend answers
    state.nhRatingsRetryAt = val ? Date.now() + 60000 : 0
  },
  setServerSettings(state, val) {
    state.serverSettings = val
    this.$localStore.setServerSettings(state.serverSettings)
  }
}
