<template>
  <div class="w-full layout-wrapper bg-bg">
    <div v-if="nhThemeActive" id="nh-ambient-bg" :style="{ opacity: nhCinematicCoverUrl ? 0 : 1 }" />
    <div v-if="nhThemeActive" id="nh-home-bg" :class="{ 'nh-cinematic-item': nhCinematicMode === 'item', 'nh-bg-visible': !!nhCinematicCoverUrl }" :style="{ opacity: nhCinematicCoverUrl ? 1 : 0 }">
      <div v-for="(layer, i) in nhBgLayers" :key="i" class="nh-bg-layer" :style="{ backgroundImage: layer.url ? `url(${layer.url})` : 'none', opacity: i === nhBgActiveIdx ? 1 : 0 }" />
    </div>
    <app-appbar />
    <div id="content" class="overflow-hidden relative" :class="isPlayerOpen ? 'playerOpen' : ''">
      <Nuxt :key="currentLang" />
    </div>
    <app-audio-player-container ref="streamContainer" />
    <modals-libraries-modal />
    <modals-playlists-add-create-modal />
    <modals-select-local-folder-modal />
    <modals-rssfeeds-rss-feed-modal />
    <app-side-drawer :key="currentLang" />
    <nh-dev-panel v-if="showNhDevPanel" @close="showNhDevPanel = false" />
    <readers-reader />
    <app-update-prompt v-if="showUpdatePrompt" :latest-tag="updateLatestTag" :latest-url="updateLatestUrl" :is-player-open="isPlayerOpen" @dismiss="onUpdateDismiss" @silence="onUpdateSilence" @auto-hide="showUpdatePrompt = false" />
    <modals-nanohive-compat-modal v-model="showNhCompatWarning" />
  </div>
</template>

<script>
import { CapacitorHttp } from '@capacitor/core'
import { AbsLogger } from '@/plugins/capacitor'
import { AbsCfZeroTrust } from '@/plugins/capacitor/AbsCfZeroTrust'
import { NH_BASE_THEMES, NH_GLASS_EFFECT_CONTROLS } from '@/store/index'
import { Dialog } from '@capacitor/dialog'
import { loadNhFont } from '@/utils/nhFont'

export default {
  data() {
    return {
      inittingLibraries: false,
      hasMounted: false,
      showNhDevPanel: false,
      disconnectTime: 0,
      socketDisconnectedTime: 0,
      syncLocalSessionsTimeout: null,
      // Set when returning to the app: progress made on another device meanwhile may never have arrived
      progressMayBeStale: false,
      timeLostFocus: 0,
      currentLang: null,
      cfSessionListener: null,
      cfRefreshInProgress: false,
      showUpdatePrompt: false,
      updateLatestTag: '',
      updateLatestUrl: '',
      showNhCompatWarning: false,
      nhCompatCheckTimeouts: [],
      // Cinematic background crossfade: two layers, ping-ponged so the incoming
      // cover fades in over the outgoing one. Mirrors NH source's setHomeBg()
      // (enhancements.js) rather than a single swapped background-image.
      nhBgLayers: [{ url: null }, { url: null }],
      nhBgActiveIdx: -1
    }
  },
  watch: {
    nhCinematicCoverUrl: {
      immediate: true,
      handler(val) {
        this.setNhBg(val)
      }
    },
    nhSettings: {
      immediate: true,
      handler(val) {
        this.applyNhCustomizations(val)
      }
    },
    // Keeps html[data-theme] in sync with the actual nhThemeActive state,
    // including on initial app load — SideDrawer.vue's toggle only ever set
    // this attribute in response to a manual click, so a fresh install (where
    // nhThemeActive now defaults to true) never got it set at all, silently
    // breaking every nh-theme.css rule scoped under html[data-theme='nanohive']
    // (cinematic background, Recent Series, backdrop-filter chrome) while
    // anything using inline var(--nh-*) kept working. Only handles turning it
    // on here — turning off still needs the async previousTheme lookup that
    // SideDrawer.vue's toggle and NanohiveCompatModal.vue already do correctly,
    // and there's nothing to clean up on a fresh mount where it's already off.
    nhThemeActive: {
      immediate: true,
      handler(val) {
        if (val) {
          document.documentElement.dataset.theme = 'nanohive'
          loadNhFont()
          this.fetchNhServerConfig()
        }
      }
    },
    // Which server and user the NanoHive state belongs to. A server switch or logout drops everything
    // cached from the old one (locks, ratings, series covers, avatars), signing in as a different user
    // loads that user's own settings, and a fresh login fetches the server's NanoHive config, which
    // used to be fetched once at app start, usually before there was a server to ask.
    progressConflicts(list) {
      if (list.length) this.askAboutProgressConflicts()
    },
    // Back to Auto while the backend is unknown: find out now rather than at the next app start
    '$store.state.nhSettings.nhServerMode'(mode) {
      if (mode === 'auto' && this.$store.state.nhBackend === null && this.nhThemeActive) this.fetchNhServerConfig()
    },
    // The server may have gained a NanoHive backend since the last check, so look again from time to time
    // while it is marked absent
    $route() {
      if (this.$store.state.nhBackend === 'absent' && this.nhThemeActive && Date.now() - (this._nhBackendCheckedAt || 0) > 60000) this.fetchNhServerConfig()
    },
    nhServerKey(val, old) {
      const [oldServer, oldUser] = (old || '|').split('|')
      const [server, user] = (val || '|').split('|')
      if ((oldServer && oldServer !== server) || (oldUser && !user)) this.$store.commit('resetNhCaches')
      // A different user signed in (including after a logout, when oldUser is empty), or signed out
      if ((user && oldUser !== user) || (oldUser && !user)) this.$store.dispatch('loadNhSettings')
      if (server && user && this.nhThemeActive) this.fetchNhServerConfig()
    },
    'nhStoreHomeCoverUrl'(val) {
      if (!val) return
      // The value is only needed at the next cold start, so don't write it on every slide change
      clearTimeout(this._nhHomeBgTimer)
      this._nhHomeBgTimer = setTimeout(() => this.flushNhHomeBg(), 5000)
    },
    networkConnected: {
      handler(newVal, oldVal) {
        if (!this.hasMounted) {
          // watcher runs before mount, handling libraries/connection should be handled in mount
          return
        }
        if (newVal) {
          console.log(`[default] network connected changed ${oldVal} -> ${newVal}`)
          if (!this.user) {
            this.attemptConnection()
          } else if (!this.currentLibraryId) {
            this.initLibraries()
          } else {
            var timeSinceDisconnect = Date.now() - this.disconnectTime
            if (timeSinceDisconnect > 5000) {
              console.log('[default] Time since disconnect was', timeSinceDisconnect, 'sync with server')
              this.scheduleSyncLocalSessions()
            }
          }
        } else {
          console.log(`[default] lost network connection`)
          this.disconnectTime = Date.now()
        }
      }
    },
    socketConnected: {
      handler(newVal, oldVal) {
        if (!this.hasMounted) {
          // watcher runs before mount, handling libraries/connection should be handled in mount
          return
        }
        if (newVal) {
          // if we havent been receiving socket events then external progress updates may have been missed
          const timeSinceDisconnect = Date.now() - this.socketDisconnectedTime
          if (timeSinceDisconnect > 30000 && this.isPlayerOpen) {
            console.log('[default] socket reconnected after ' + timeSinceDisconnect + 'ms and player is open, triggering server media progress sync')
            // used for triggering a server media progress sync if local media item is open in player
            this.$eventBus.$emit('socket-reconnected')
          } else {
            console.log('[default] socket reconnected after ' + timeSinceDisconnect + 'ms')
          }

          if (timeSinceDisconnect > 30000 || this.progressMayBeStale) {
            // Downloaded items play from local media progress so it needs to be updated even if they are not open in the player
            this.scheduleSyncLocalSessions()
          }
        } else {
          console.log('[default] socket disconnected')
          this.socketDisconnectedTime = Date.now()
        }
      }
    }
  },
  computed: {
    isPlayerOpen() {
      return this.$store.getters['getIsPlayerOpen']
    },
    networkConnected() {
      return this.$store.state.networkConnected
    },
    socketConnected() {
      return this.$store.state.socketConnected
    },
    user() {
      return this.$store.state.user.user
    },
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    currentLibraryName() {
      return this.$store.getters['libraries/getCurrentLibraryName']
    },
    attemptingConnection: {
      get() {
        return this.$store.state.attemptingConnection
      },
      set(val) {
        this.$store.commit('setAttemptingConnection', val)
      }
    },
    nhThemeActive() {
      return this.$store.state.nhThemeActive
    },
    currentPlaybackSession() {
      return this.$store.state.currentPlaybackSession
    },
    progressConflicts() {
      return this.$store.state.user.progressConflicts
    },
    nhServerKey() {
      return `${this.$store.state.user.serverConnectionConfig?.id || ''}|${this.$store.state.user.user?.id || ''}`
    },
    nhStoreHomeCoverUrl() {
      return this.$store.state.nhHomeCoverUrl
    },
    nhSettings() {
      return this.$store.state.nhSettings
    },
    // Page-context cinematic mode, ported from enhancements.js manageCinematic():
    // item detail + series detail get the darker "item" treatment, home + the
    // remaining library/settings pages get the lighter "home" treatment reusing
    // the last-known home cover. Any other route (connect, downloads, logs, etc.)
    // has no NH equivalent, so the cinematic layer stays off.
    nhCinematicMode() {
      // NH source: manageCinematic() cinematicBg off-switch (enhancements.js:3004).
      if (!this.nhThemeActive || this.nhSettings.cinematicBg === false) return null
      const name = this.$route.name || ''
      if (name.startsWith('item-id')) return 'item'
      if (name === 'bookshelf-series-id') return 'item'
      if (name === 'bookshelf') return 'home'
      if (name.startsWith('bookshelf-') || name === 'settings' || name === 'account' || name === 'stats') return 'home'
      return null
    },
    nhCinematicCoverUrl() {
      const mode = this.nhCinematicMode
      if (!mode) return null

      if (mode === 'item') {
        const name = this.$route.name || ''
        if (name === 'bookshelf-series-id') {
          // Series detail → first book's cover (NH: enhancements.js manageCinematic() isSeriesDetail branch)
          const series = this.$store.state.globals.series
          const firstBook = series?.books?.[0]
          if (firstBook) return this.$store.getters['globals/getLibraryItemCoverSrc'](firstBook)
          return this.nhStoreHomeCoverUrl
        }
        // Item detail → its own cover (NH: itemPage branch)
        const itemId = this.$route.params?.id
        if (itemId && !itemId.startsWith('local')) {
          return this.$store.getters['globals/getLibraryItemCoverSrcById'](itemId)
        }
        return this.nhStoreHomeCoverUrl
      }

      // 'home' mode: active hero-carousel slide cover (published by HeroCarousel.vue),
      // or the cached last-known one on library sub-pages/settings (NH: getHomeBgUrl())
      return this.nhStoreHomeCoverUrl
    }
  },
  methods: {
    // This device and the server disagree about where you are, and the merge picked the EARLIER of the
    // two positions (a step back that hasn't reached the server, or a stale start). Say so and let the
    // user decide: the choice already applied stays unless they pick the other one.
    async askAboutProgressConflicts() {
      const conflicts = this.$store.state.user.progressConflicts
      this.$store.commit('user/clearProgressConflicts')
      const groups = [
        [conflicts.filter((c) => c.applied === 'local'), 'MessageProgressKeptEarlier', 'ButtonProgressKeepDevice', 'ButtonProgressUseServer'],
        [conflicts.filter((c) => c.applied === 'server'), 'MessageProgressUsedServerLater', 'ButtonProgressKeepServer', 'ButtonProgressUseDevice']
      ]
      for (const [group, messageKey, keepLabel, switchLabel] of groups) {
        if (!group.length) continue
        const { value: keepCurrent } = await Dialog.confirm({
          title: this.$strings.HeaderConfirm,
          message: this.$getString(messageKey, [group.length]),
          okButtonTitle: this.$strings[keepLabel],
          cancelButtonTitle: this.$strings[switchLabel]
        })
        if (keepCurrent) continue
        // The user chose the other position: put that record in place
        group.forEach((c) => this.$store.commit('user/updateUserMediaProgress', c.applied === 'local' ? c.server : c.local))
      }
    },
    flushNhHomeBg() {
      clearTimeout(this._nhHomeBgTimer)
      const url = this.nhStoreHomeCoverUrl
      if (!url) return
      try {
        localStorage.setItem('nh-home-bg-url', url)
      } catch (e) {}
    },
    // NH source: uiServerSettings load (enhancements.js:83) + NH_LOCKS
    // (enhancements.js:133-137) — admin-set feature kill-switches, applied live.
    // Server-wide DEFAULT values (branding etc.) are saveable by an admin (see
    // settings-nanohive.vue) but not auto-applied here — this app persists a
    // user's own settings locally on first NH activation already, so there's no
    // "blank slate" moment to apply them into the way NH's own per-page-load
    // injection has. Only the kill-switches, which must win regardless of a
    // user's own saved choice, are wired up on this side.
    fetchNhServerConfig(attempt = 0) {
      const epoch = this.$store.state.nhCacheEpoch
      // A request left over from before a server switch doesn't block the new server's
      if (this._fetchingNhServerConfig && this._nhServerConfigEpoch === epoch) return
      // Nothing to ask until there's a server; the nhServerKey watcher calls this again after login
      if (!this.$store.state.user.serverConnectionConfig?.address) return
      this._fetchingNhServerConfig = true
      this._nhServerConfigEpoch = epoch
      this._nhBackendCheckedAt = Date.now()
      // Repeats by itself below, so it never opens the Cloudflare login; it only waits for one that is open
      this.$nativeHttp
        .get('/_nh/server-config.json', { openCfLogin: false })
        .then((cfg) => {
          if (this.$store.state.nhCacheEpoch !== epoch) return
          this.$store.commit('setNhServerConfig', cfg)
          this.setNhBackend('present')
        })
        .catch((err) => {
          if (this.$store.state.nhCacheEpoch !== epoch) return
          this.$store.commit('setNhServerConfig', {})
          // 404 means the server has no NanoHive backend. Any other failure (no signal, Cloudflare not
          // ready, a server error) says nothing about that, so the answer stays unknown.
          if (err?.status === 404) this.setNhBackend('absent', 'server-config.json answered 404')
          // A server with no NanoHive backend says 404 and that's final; anything else (no signal,
          // Cloudflare not ready yet) gets another try instead of sticking until the app restarts
          if (err?.status !== 404 && attempt < 3) {
            setTimeout(() => this.fetchNhServerConfig(attempt + 1), [15000, 45000, 120000][attempt])
          }
        })
        .then(() => {
          if (this._nhServerConfigEpoch === epoch) this._fetchingNhServerConfig = false
        })
    },
    // Records whether the server has a NanoHive backend. A change is written to the in-app logs, so a
    // wrong "absent" (a proxy or Cloudflare rule can also answer 404) can be seen there.
    setNhBackend(value, why = '') {
      if (this.$store.state.nhBackend === value) return
      this.$store.commit('setNhBackend', value)
      AbsLogger.info({ tag: 'nanohive', message: `NanoHive server backend ${value}${why ? ` (${why})` : ''}` })
    },
    async checkForUpdates() {
      if (this.$platform !== 'android') return
      const enabled = localStorage.getItem('cfzt_update_checks_enabled')
      if (enabled === 'false') return

      const CFZT_CURRENT_TAG = this.$config.cfztVersion

      // If the running version changed since the last launch — any install or update,
      // forward or backward — clear the cooldown and dismissal instead of carrying over
      // stale state from the previous install. Otherwise a "remind me later" click on
      // v11.2 could silently suppress the prompt for up to 5 days after updating to
      // v11.3, even if v11.4 ships the next day; and a downgrade would inherit a
      // dismissal for a version that's now newer than what's actually installed.
      const lastSeenVersion = localStorage.getItem('cfzt_last_seen_version')
      if (lastSeenVersion !== CFZT_CURRENT_TAG) {
        localStorage.removeItem('cfzt_last_check')
        localStorage.removeItem('cfzt_dismissed_tag')
        localStorage.setItem('cfzt_last_seen_version', CFZT_CURRENT_TAG)
      }

      const fiveDays = 5 * 24 * 60 * 60 * 1000
      const lastCheck = parseInt(localStorage.getItem('cfzt_last_check') || '0')
      const now = Date.now()

      let latestTag, latestUrl

      if (now - lastCheck >= fiveDays) {
        try {
          const response = await CapacitorHttp.get({
            url: 'https://api.github.com/repos/claudepc42/audiobookshelf-app-cloudflare-zero-trust/releases/latest',
            headers: { Accept: 'application/vnd.github+json' }
          })
          if (response.status !== 200 || !response.data) return
          latestTag = response.data.tag_name
          latestUrl = response.data.html_url
          localStorage.setItem('cfzt_cached_tag', latestTag)
          localStorage.setItem('cfzt_cached_url', latestUrl)
        } catch (e) {
          return
        }
      } else {
        latestTag = localStorage.getItem('cfzt_cached_tag')
        latestUrl = localStorage.getItem('cfzt_cached_url')
        if (!latestTag) return
      }

      const dismissedTag = localStorage.getItem('cfzt_dismissed_tag')
      if (dismissedTag === latestTag) return

      const currentVersion = parseFloat(CFZT_CURRENT_TAG.replace(/^v/, ''))
      const latestVersion = parseFloat(latestTag.replace(/^v/, ''))
      if (isNaN(latestVersion) || latestVersion <= currentVersion) return

      this.updateLatestTag = latestTag
      this.updateLatestUrl = latestUrl
      this.showUpdatePrompt = true
    },
    onUpdateDismiss() {
      localStorage.setItem('cfzt_last_check', String(Date.now()))
      this.showUpdatePrompt = false
    },
    onUpdateSilence() {
      localStorage.setItem('cfzt_last_check', String(Date.now()))
      localStorage.setItem('cfzt_dismissed_tag', this.updateLatestTag)
      this.showUpdatePrompt = false
    },
    async loadSavedSettings() {
      const userSavedServerSettings = await this.$localStore.getServerSettings()
      if (userSavedServerSettings) {
        this.$store.commit('setServerSettings', userSavedServerSettings)
      }

      await this.$store.dispatch('user/loadUserSettings')
    },
    async attemptConnection() {
      console.warn('[default] attemptConnection')
      if (!this.networkConnected) {
        console.warn('[default] No network connection')
        AbsLogger.info({ tag: 'default', message: 'attemptConnection: No network connection' })
        return
      }
      if (this.attemptingConnection) {
        return
      }
      this.attemptingConnection = true

      const deviceData = await this.$db.getDeviceData()
      let serverConfig = null
      if (deviceData) {
        this.$store.commit('globals/setHapticFeedback', deviceData.deviceSettings?.hapticFeedback)

        if (deviceData.lastServerConnectionConfigId && deviceData.serverConnectionConfigs.length) {
          serverConfig = deviceData.serverConnectionConfigs.find((scc) => scc.id == deviceData.lastServerConnectionConfigId)
        }
      }

      if (!serverConfig) {
        // No last server config set
        this.attemptingConnection = false
        AbsLogger.info({ tag: 'default', message: 'attemptConnection: No last server config set' })
        return
      }

      AbsLogger.info({ tag: 'default', message: `attemptConnection: Got server config, attempt authorize (${serverConfig.name})` })

      // Cold-start authorize has no CF session awareness of its own — refresh a stale
      // CF session before authorizing, instead of authorizing against a CF login page
      // returned as HTML and failing with no explanation or auto-reauth.
      // (no-ops for non-CF connections; a failed or cancelled refresh just proceeds and lets the
      // authorize call fail normally if the session is actually stale)
      const cfRefreshedConfig = await this.$nativeHttp.refreshCfSessionIfStale(serverConfig)
      if (cfRefreshedConfig) serverConfig = cfRefreshedConfig

      const nativeHttpOptions = {
        headers: {
          Authorization: `Bearer ${serverConfig.token}`
        },
        connectTimeout: 6000,
        serverConnectionConfig: serverConfig
      }
      let authFailed = false
      const authRes = await this.$nativeHttp.post(`${serverConfig.address}/api/authorize`, null, nativeHttpOptions).catch((error) => {
        authFailed = true
        AbsLogger.error({ tag: 'default', message: `attemptConnection: Server auth failed (${serverConfig.name}): ${error?.message || error}` })
        return false
      })

      if (!authRes || typeof authRes !== 'object' || !authRes.user) {
        if (!authFailed) {
          // The request itself succeeded but the body wasn't an authorize response
          AbsLogger.error({ tag: 'default', message: `attemptConnection: Authorize response missing expected data, likely a stale CF session (${serverConfig.name})` })
        }
        this.attemptingConnection = false
        return
      }

      const { user, userDefaultLibraryId, serverSettings, ereaderDevices } = authRes
      this.$store.commit('setServerSettings', serverSettings)
      this.$store.commit('libraries/setEReaderDevices', ereaderDevices)

      if (this.$isValidVersion(serverSettings.version, '2.26.0')) {
        // Check if the server is using the new JWT auth and is still using an old token in the server config
        // If so, redirect to /connect and request to re-login.
        // /api/authorize never returns accessToken/refreshToken (only /login does), so
        // isOldToken alone can't be trusted here the way ServerConnectForm.vue trusts it
        // right after a fresh /login response -- a device that already migrated to the
        // new token system has no way to prove that from this response. Whether a refresh
        // token is on file is: a device that's never completed the new-auth login has
        // none and genuinely needs the real re-login below; one that has already migrated
        // keeps working normally even if this response's isOldToken looks stale/wrong.
        const looksOld = serverConfig.token === user.token || user.isOldToken
        const hasRefreshToken = looksOld ? !!(await this.$db.getRefreshToken(serverConfig.id)) : true
        if (looksOld) {
          AbsLogger.info({ tag: 'default', message: `attemptConnection: authorize response looks like an old token (tokenMatches=${serverConfig.token === user.token}, isOldToken=${!!user.isOldToken}), hasRefreshToken=${hasRefreshToken} (${serverConfig.name})` })
        }
        if (!hasRefreshToken && looksOld) {
          this.attemptingConnection = false
          AbsLogger.info({ tag: 'default', message: `attemptConnection: Server is using new JWT auth but config is still using an old token (server version: ${serverSettings.version}) (${serverConfig.name})` })
          // Clear last server config
          await this.$store.dispatch('user/logout')
          this.$router.push(`/connect?error=oldAuthToken&serverConnectionConfigId=${serverConfig.id}`)
          return
        }

        // Token may have been refreshed during the authorize call so refetch from store
        serverConfig.token = this.$store.getters['user/getToken'] || serverConfig.token
      }

      // Set library - Use last library if set and available fallback to default user library
      const lastLibraryId = await this.$localStore.getLastLibraryId()
      if (lastLibraryId && (!user.librariesAccessible.length || user.librariesAccessible.includes(lastLibraryId))) {
        this.$store.commit('libraries/setCurrentLibrary', lastLibraryId)
      } else if (userDefaultLibraryId) {
        this.$store.commit('libraries/setCurrentLibrary', userDefaultLibraryId)
      }
      serverConfig.version = serverSettings.version
      // The authorize call can have renewed the CF session (nativeHttp opens the login and saves the new
      // cookie into the store). serverConfig was read before that, so saving it as it is would put the
      // old cookie back.
      const renewedConfig = this.$store.state.user.serverConnectionConfig
      if (renewedConfig?.id === serverConfig.id) {
        serverConfig.customHeaders = renewedConfig.customHeaders
        serverConfig.isSsoAuth = renewedConfig.isSsoAuth || serverConfig.isSsoAuth
      }
      const serverConnectionConfig = await this.$db.setServerConnectionConfig(serverConfig)

      this.$store.commit('user/setUser', user)
      this.$store.commit('user/setAccessToken', serverConnectionConfig.token)
      this.$store.commit('user/setServerConnectionConfig', serverConnectionConfig)
      this.$store.commit('user/setIsHydratedFromCache', false)
      this.$localStore.setCachedUser(serverConnectionConfig.id, this.$store.state.user.user)

      this.$socket.connect(serverConnectionConfig.address, serverConnectionConfig.token)

      AbsLogger.info({ tag: 'default', message: `attemptConnection: Successful connection to last saved server config (${serverConnectionConfig.name})` })
      await this.initLibraries()
      this.attemptingConnection = false
    },
    itemRemoved(libraryItem) {
      if (this.$route.name.startsWith('item')) {
        if (this.$route.params.id === libraryItem.id) {
          this.$router.replace(`/bookshelf`)
        }
      }
    },
    async initLibraries() {
      if (this.inittingLibraries) {
        return
      }
      this.inittingLibraries = true
      await this.$store.dispatch('libraries/load')

      AbsLogger.info({ tag: 'default', message: `initLibraries loading library ${this.currentLibraryName}` })
      await this.$store.dispatch('libraries/fetch', this.currentLibraryId)
      this.$eventBus.$emit('library-changed')
      this.inittingLibraries = false
    },
    /**
     * Network and socket usually reconnect together, so wait and only sync once.
     * The delay also keeps this from refreshing an expired token at the same time as requests made on reconnect.
     */
    scheduleSyncLocalSessions() {
      clearTimeout(this.syncLocalSessionsTimeout)
      this.syncLocalSessionsTimeout = setTimeout(() => {
        this.progressMayBeStale = false
        this.syncLocalSessions(false)
      }, 4000)
    },
    async syncLocalSessions(isFirstSync) {
      if (!this.user) {
        console.log('[default] No need to sync local sessions - not connected to server')
        return
      }

      AbsLogger.info({ tag: 'default', message: 'Calling syncLocalSessions' })
      const response = await this.$db.syncLocalSessionsWithServer(isFirstSync)
      if (response?.error) {
        await AbsLogger.error({ tag: 'default', message: `syncLocalSessions: Failed to sync local sessions: ${response.error}` })
      } else {
        await AbsLogger.info({ tag: 'default', message: 'syncLocalSessions: Successfully synced local sessions' })
        // Reload local media progresses
        await this.$store.dispatch('globals/loadLocalMediaProgress')
      }
    },
    userUpdated(user) {
      if (this.user?.id == user.id) {
        this.$store.commit('user/setUser', user)
        const serverId = this.$store.state.user.serverConnectionConfig?.id
        if (serverId) this.$localStore.setCachedUser(serverId, this.$store.state.user.user)
      }
    },
    async userMediaProgressUpdated(payload) {
      const prog = payload.data // MediaProgress
      await AbsLogger.info({ tag: 'default', message: `userMediaProgressUpdate: Received updated media progress for current user from socket event. Media item id ${payload.id}` })
      const mediaProgressId = payload.id
      const itemLabel = `${prog.libraryItemId}${prog.episodeId ? ` episodeId: ${prog.episodeId}` : ''}`

      // Check if this media item is currently open in the player, paused, and this progress update is coming from a different session
      const isMediaOpenInPlayer = this.$store.getters['getIsMediaStreaming'](prog.libraryItemId, prog.episodeId)
      if (isMediaOpenInPlayer && this.$store.getters['getCurrentPlaybackSessionId'] !== payload.sessionId && !this.$store.state.playerIsPlaying) {
        await AbsLogger.info({ tag: 'default', message: `userMediaProgressUpdate: Updating paused player playback time to ${payload.data.currentTime} (${itemLabel}, mediaProgressId: ${mediaProgressId})` })
        this.$eventBus.$emit('playback-time-update', payload.data.currentTime)
      }

      // Get local media progress if exists
      const localProg = await this.$db.getLocalMediaProgressForServerItem({ libraryItemId: prog.libraryItemId, episodeId: prog.episodeId })

      let newLocalMediaProgress = null
      // Progress update is more recent then local progress
      if (localProg && localProg.lastUpdate < prog.lastUpdate) {
        if (localProg.currentTime == prog.currentTime && localProg.isFinished == prog.isFinished) {
          await AbsLogger.info({ tag: 'default', message: `userMediaProgressUpdate: server lastUpdate is more recent but progress is up-to-date (${itemLabel}, mediaProgressId: ${mediaProgressId}, server lastUpdate=${prog.lastUpdate} > local lastUpdate=${localProg.lastUpdate})` })
          return
        }

        // Server progress is more up-to-date
        await AbsLogger.info({ tag: 'default', message: `userMediaProgressUpdate: Syncing server progress to local (${itemLabel}, mediaProgressId: ${mediaProgressId}, server lastUpdate=${prog.lastUpdate} > local lastUpdate=${localProg.lastUpdate})` })
        const syncPayload = {
          localMediaProgressId: localProg.id,
          mediaProgress: prog
        }
        newLocalMediaProgress = await this.$db.syncServerMediaProgressWithLocalMediaProgress(syncPayload)
      } else if (!localProg) {
        // Check if local library item exists
        //   local media progress may not exist yet if it hasn't been played
        const localLibraryItem = await this.$db.getLocalLibraryItemByLId(prog.libraryItemId)
        if (localLibraryItem) {
          if (prog.episodeId) {
            // If episode check if local episode exists
            const lliEpisodes = localLibraryItem.media.episodes || []
            const localEpisode = lliEpisodes.find((ep) => ep.serverEpisodeId === prog.episodeId)
            if (localEpisode) {
              // Add new local media progress
              const syncPayload = {
                localLibraryItemId: localLibraryItem.id,
                localEpisodeId: localEpisode.id,
                mediaProgress: prog
              }
              newLocalMediaProgress = await this.$db.syncServerMediaProgressWithLocalMediaProgress(syncPayload)
            }
          } else {
            // Add new local media progress
            const syncPayload = {
              localLibraryItemId: localLibraryItem.id,
              mediaProgress: prog
            }
            newLocalMediaProgress = await this.$db.syncServerMediaProgressWithLocalMediaProgress(syncPayload)
          }
        } else {
          console.log(`[default] userMediaProgressUpdate no local media progress or lli found for this server item ${prog.id}`)
        }
      }

      if (newLocalMediaProgress?.id) {
        await AbsLogger.info({ tag: 'default', message: `userMediaProgressUpdate: Local media progress updated (${itemLabel}, localId: ${newLocalMediaProgress.id})` })
        this.$store.commit('globals/updateLocalMediaProgress', newLocalMediaProgress)
      }
    },
    async visibilityChanged() {
      if (document.visibilityState === 'visible') {
        const elapsedTimeOutOfFocus = Date.now() - this.timeLostFocus
        console.log(`✅ [default] device visibility: has focus (${elapsedTimeOutOfFocus}ms out of focus)`)
        // If device out of focus for more than 30s then reload local media progress
        if (elapsedTimeOutOfFocus > 30000) {
          console.log(`✅ [default] device visibility: reloading local media progress`)
          // Reload local media progresses
          await this.$store.dispatch('globals/loadLocalMediaProgress')
          // Re-resolve LAN vs remote endpoint after being out of focus
          if (this.$platform === 'android' || this.$platform === 'ios') {
            this.$db.resolveEndpoint().catch(() => {})
          }
          // Android can freeze the app in the background. A socket that died back then is only noticed now, so it
          // looks like a short drop and the 30 second check in the socketConnected watcher misses it. Sync now if
          // the socket looks alive, otherwise the watcher does it once the socket has reconnected.
          this.progressMayBeStale = true
          if (this.socketConnected) this.scheduleSyncLocalSessions()
        }
        if (document.visibilityState === 'visible') {
          this.$eventBus.$emit('device-focus-update', true)
        }
      } else {
        console.log('⛔️ [default] device visibility: does NOT have focus')
        this.timeLostFocus = Date.now()
        this.$eventBus.$emit('device-focus-update', false)
      }
    },
    async handleCfExpired() {
      if (this.cfRefreshInProgress || (this.$platform !== 'android' && this.$platform !== 'ios')) return
      const serverConfig = this.$store.state.user.serverConnectionConfig
      if (!serverConfig?.address) return
      this.$store.commit('setCfSessionExpired', true)
      this.cfRefreshInProgress = true
      try {
        // Native code already checked the session before notifying, so skip the probe. Right after a login that
        // check can still be about the old session, so look again instead of opening the login a second time.
        const { status } = await this.$nativeHttp.ensureCfSession(serverConfig, { assumeStale: !this.$nativeHttp.isCfLoginFresh() })
        if (status === 'refreshed') {
          this.$toast.success(this.$strings.ToastCloudflareSessionRefreshedTryAgain)
        } else if (status === 'failed') {
          this.$toast.error(this.$strings.ToastCloudflareSessionExpired)
        }
      } finally {
        this.cfRefreshInProgress = false
      }
    },
    changeLanguage(code) {
      console.log('Changed lang', code)
      this.currentLang = code
      document.documentElement.lang = code
    },
    // The background picture comes from the saved copy of the cover when there is one (no request), and from
    // the live URL only when it could not be saved. A CSS background cannot report a failed load or retry, so
    // it must never be pointed at a live URL directly if a saved copy can stand in.
    setNhBg(url) {
      if (!url) return
      if (this.nhBgSourceUrl === url) return
      this.nhBgSourceUrl = url
      if (this.nhBgStop) this.nhBgStop()
      this.nhBgStop = this.$coverCache.use(url, (src) => this.applyNhBg(src), 'full')
    },
    applyNhBg(src) {
      if (!src) return
      if (this.nhBgLayers[this.nhBgActiveIdx]?.url === src) return
      const nextIdx = this.nhBgActiveIdx === 0 ? 1 : 0
      this.$set(this.nhBgLayers, nextIdx, { url: src })
      this.nhBgActiveIdx = nextIdx
    },
    // True if the cinematic background is either not attempting to show anything
    // right now (nothing to check), or is actually rendering correctly. False
    // means NanoHive's blur/backdrop-filter effects aren't working on this device
    // — either the WebView doesn't support the CSS at all, or a cover was set but
    // never actually painted (some other silent failure).
    isNhCinematicWorking() {
      const supportsBlur = CSS.supports('backdrop-filter', 'blur(1px)') || CSS.supports('-webkit-backdrop-filter', 'blur(1px)')
      if (!supportsBlur) return false

      if (this.nhCinematicCoverUrl) {
        const homeBg = document.getElementById('nh-home-bg')
        if (!homeBg) return false
        const activeLayer = homeBg.querySelectorAll('.nh-bg-layer')[this.nhBgActiveIdx]
        if (!activeLayer) return false
        const layerCs = getComputedStyle(activeLayer)
        if (layerCs.backgroundImage === 'none') return false
        if (parseFloat(getComputedStyle(homeBg).opacity) < 0.5) return false
      }
      return true
    },
    // Scheduled twice (15s, 60s after mount) rather than once, so a cinematic
    // background that just hasn't loaded a cover yet by the first check gets a
    // second chance before we conclude anything's actually broken.
    async checkNhCompatAndWarn() {
      if (!this.nhThemeActive || this.showNhCompatWarning) return
      const warnedVersion = await this.$localStore.getNhCompatWarnedVersion()
      if (warnedVersion === this.$config.cfztVersion) return
      if (this.isNhCinematicWorking()) return
      this.showNhCompatWarning = true
      await this.$localStore.setNhCompatWarnedVersion(this.$config.cfztVersion)
    },
    // Ported from enhancements.js applySettings() (lines 101-129): resolves the
    // active base theme + accent colour into the same CSS custom properties
    // core.js declares on :root, plus the font-family/scale vars. Setting them as
    // inline styles on <html> lets them override nh-theme.css's static defaults
    // without duplicating the theme file's selectors.
    applyNhCustomizations(settings) {
      if (!settings) return
      const theme = NH_BASE_THEMES[settings.baseTheme] || NH_BASE_THEMES.warm
      const accent = settings.accentColor || '#e0c27a'
      const root = document.documentElement.style

      root.setProperty('--nh-canvas', theme.canvas)
      root.setProperty('--nh-rail', theme.rail)
      root.setProperty('--nh-raised', theme.raised)
      root.setProperty('--nh-bg-rgb', theme.rgb)
      root.setProperty('--nh-amber', accent)
      root.setProperty('--nh-amber-hover', accent + 'ee')
      root.setProperty('--nh-amber-rgb', this.hexToRgbTriplet(accent))
      root.setProperty('--nh-amber-shadow', this.hexToRgba(accent, 0.3))
      root.setProperty('--nh-amber-tint', this.hexToRgba(accent, 0.12))
      root.setProperty('--nh-serif', `"${settings.mainFont || 'Merriweather'}", "Spectral", Georgia, serif`)
      root.setProperty('--nh-font-scale', settings.fontScale || 1)
      root.setProperty('--nh-drawer-font-scale', settings.drawerFontScale || 1)

      // Re-apply any glass-effect values saved via the NH UI Glass Effect
      // Tuner, so a Save there actually survives the next app launch instead
      // of just being a same-session live preview (DevPanel.vue's sliders
      // write straight to these same CSS vars for the live-preview part).
      // NH_GLASS_EFFECT_CONTROLS' unit metadata matters here: nh-theme.css
      // consumes several of these via filter: blur(var(--nh-cine-blur)) —
      // a bare unitless number substituted into blur() is invalid CSS at
      // computed-value time, which drops the whole filter function back to
      // its initial value (effectively 0 blur), not the fallback inside
      // var(--nh-cine-blur, 12px) (that fallback only applies when the
      // property is unset, not when it's set to something invalid). Writing
      // String(val) directly here (no unit) was exactly that bug — the
      // saved value itself was always correct, which is why the tuner's own
      // slider still read the right number even while blur visibly sat at
      // 0, and why manually nudging the slider "fixed" it (DevPanel's own
      // apply() always appended the unit correctly; only this
      // reapply-on-mount path skipped it).
      if (settings.nhGlassEffect?.cssVars) {
        Object.entries(settings.nhGlassEffect.cssVars).forEach(([prop, val]) => {
          const ctrl = NH_GLASS_EFFECT_CONTROLS.find((c) => c.prop === prop)
          const num = parseFloat(val)
          root.setProperty(prop, ctrl?.unit ? `${num}${ctrl.unit}` : String(num))
        })
      }

      if (settings.mainFont && settings.mainFont.toLowerCase() !== 'spectral') {
        let link = document.getElementById('nh-custom-font-link')
        if (!link) {
          link = document.createElement('link')
          link.id = 'nh-custom-font-link'
          link.rel = 'stylesheet'
          document.head.appendChild(link)
        }
        const fontUrl = `https://fonts.googleapis.com/css2?family=${settings.mainFont.replace(/ /g, '+')}:wght@400;500;600;700&display=swap`
        if (link.href !== fontUrl) link.href = fontUrl
      }

      document.documentElement.classList.toggle('nh-stock-series', settings.customSeriesCards === false)
    },
    // NH source: enhancements.js hexToRgba() (lines 89-95)
    // A channel of 00 is a real value: the old `parseInt(...) || default` read it as missing, which
    // turned orange (#ff9800) into salmon and cyan (#00bcd4) into pale pink. The whole value is
    // checked once instead, and only a malformed one falls back to the default gold.
    hexChannels(hex) {
      const valid = typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex)
      const value = valid ? hex : '#e0c27a'
      return [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)]
    },
    hexToRgba(hex, alpha) {
      const [r, g, b] = this.hexChannels(hex)
      return `rgba(${r}, ${g}, ${b}, ${alpha})`
    },
    // Raw "r, g, b" triplet (no NH source equivalent by this name — NH only ever
    // needs pre-baked rgba() strings at fixed alphas; our CSS also has decorative
    // amber-tinted borders/backgrounds at other alphas, so this lets those respect
    // the user's accentColor setting the same way --nh-bg-rgb does for the theme).
    hexToRgbTriplet(hex) {
      return this.hexChannels(hex).join(', ')
    }
  },
  async mounted() {
    // Restore the last-known home cover so library sub-pages/settings have a
    // cinematic background immediately, before the hero carousel (re)publishes
    // it. Mirrors NH source's localStorage.getItem('nh-home-bg') cache.
    if (!this.$store.state.nhHomeCoverUrl) {
      try {
        const cached = localStorage.getItem('nh-home-bg-url')
        if (cached) this.$store.commit('setNhHomeCoverUrl', cached)
      } catch (e) {}
    }

    this.$eventBus.$on('change-lang', this.changeLanguage)
    this.$eventBus.$on('open-nh-dev-panel', () => { this.showNhDevPanel = true })
    document.addEventListener('visibilitychange', this.visibilityChanged)
    if (this.$platform === 'android' || this.$platform === 'ios') {
      this.cfSessionListener = await AbsCfZeroTrust.addListener('cfSessionExpired', this.handleCfExpired)
    }

    this.$socket.on('user_updated', this.userUpdated)
    this.$socket.on('user_media_progress_updated', this.userMediaProgressUpdated)
    this.$socket.on('item_removed', this.itemRemoved)

    if (this.$store.state.isFirstLoad) {
      AbsLogger.info({ tag: 'default', message: `mounted: initializing first load (${this.$platform} v${this.$config.version})` })
      this.$store.commit('setIsFirstLoad', false)

      this.loadSavedSettings()

      const deviceData = await this.$db.getDeviceData()
      this.$store.commit('setDeviceData', deviceData)

      this.$setOrientationLock(this.$store.getters['getOrientationLockSetting'])

      await this.$store.dispatch('setupNetworkListener')

      if (this.$store.state.user.serverConnectionConfig && !this.$store.state.user.isHydratedFromCache) {
        AbsLogger.info({ tag: 'default', message: `mounted: Server connected, init libraries (${this.$store.getters['user/getServerConfigName']})` })
        await this.initLibraries()
      } else {
        // Either genuinely never connected, or plugins/init.client.js hydrated
        // user/serverConnectionConfig from local cache for an instant first
        // paint — either way this still needs a real, live authorize call to
        // confirm/refresh the session (attemptConnection no-ops immediately
        // if there's no network, leaving the cached state in place).
        AbsLogger.info({ tag: 'default', message: `mounted: Server not connected, attempt connection` })
        await this.attemptConnection()
      }

      await this.syncLocalSessions(true)

      this.hasMounted = true
      if (!this.user) await this.attemptConnection()

      AbsLogger.info({ tag: 'default', message: 'mounted: fully initialized' })
      this.$eventBus.$emit('abs-ui-ready')
      this.checkForUpdates()

      this.nhCompatCheckTimeouts.push(setTimeout(() => this.checkNhCompatAndWarn(), 15000))
      this.nhCompatCheckTimeouts.push(setTimeout(() => this.checkNhCompatAndWarn(), 60000))
    }
  },
  beforeDestroy() {
    clearTimeout(this.syncLocalSessionsTimeout)
    this.$eventBus.$off('change-lang', this.changeLanguage)
    this.$eventBus.$off('open-nh-dev-panel')
    document.removeEventListener('visibilitychange', this.visibilityChanged)
    this.$socket.off('user_updated', this.userUpdated)
    this.$socket.off('user_media_progress_updated', this.userMediaProgressUpdated)
    if (this.cfSessionListener) this.cfSessionListener.remove()
    this.nhCompatCheckTimeouts.forEach(clearTimeout)
    this.flushNhHomeBg()
  }
}
</script>
