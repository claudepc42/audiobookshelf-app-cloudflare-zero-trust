<template>
  <div>
    <app-audio-player ref="audioPlayer" :bookmarks="bookmarks" :sleep-timer-running="isSleepTimerRunning" :sleep-time-remaining="sleepTimeRemaining" :serverLibraryItemId="serverLibraryItemId" @selectPlaybackSpeed="showPlaybackSpeedModal = true" @updateTime="(t) => (currentTime = t)" @showSleepTimer="showSleepTimer" @showBookmarks="showBookmarks" @showSessionHistory="showSessionHistory" @playStarted="onPlayStarted" />

    <modals-playback-speed-modal v-model="showPlaybackSpeedModal" :playback-rate.sync="playbackSpeed" @update:playbackRate="updatePlaybackSpeed" @change="changePlaybackSpeed" />
    <modals-sleep-timer-modal v-model="showSleepTimerModal" :current-time="sleepTimeRemaining" :sleep-timer-running="isSleepTimerRunning" :current-end-of-chapter-time="currentEndOfChapterTime" :is-auto="isAutoSleepTimer" @change="selectSleepTimeout" @cancel="cancelSleepTimer" @increase="increaseSleepTimer" @decrease="decreaseSleepTimer" />
    <modals-bookmarks-modal v-model="showBookmarksModal" :bookmarks="bookmarks" :current-time="currentTime" :library-item-id="serverLibraryItemId" :playback-rate="playbackSpeed" @select="selectBookmark" />
    <modals-server-position-modal v-model="showServerPositionModal" :server-time="serverPositionPrompt.serverTime" :start-time="serverPositionPrompt.startTime" :server-updated-at="serverPositionPrompt.serverUpdatedAt" @use-server="useServerPosition" @keep-mine="keepMyPosition" />
    <modals-session-history-modal v-model="showSessionHistoryModal" :media-id="currentMediaId" @select="selectSession" />
  </div>
</template>

<script>
import { AbsAudioPlayer, AbsLogger } from '@/plugins/capacitor'
import { Dialog } from '@capacitor/dialog'
import CellularPermissionHelpers from '@/mixins/cellularPermissionHelpers'

export default {
  data() {
    return {
      checkingServerProgressQuietly: false,
      showServerPositionModal: false,
      serverPositionPrompt: { serverTime: 0, startTime: 0, serverUpdatedAt: 0, mediaProgress: null },
      // Session id whose server position was already compared this time the app was in front
      serverPositionCheckedFor: null,
      // Session id the question which position to keep was asked for, until it plays on
      serverPositionAskedFor: null,
      // The downloaded item Play was just tapped on, and how old its saved position was (see localLastUpdateFor)
      progressAtPlayTap: null,
      isReady: false,
      settingsLoaded: false,
      audioPlayerReady: false,
      showPlaybackSpeedModal: false,
      showBookmarksModal: false,
      showSessionHistoryModal: false,
      showSleepTimerModal: false,
      playbackSpeed: 1,
      currentTime: 0,
      isSleepTimerRunning: false,
      sleepTimerEndTime: 0,
      sleepTimeRemaining: 0,
      isAutoSleepTimer: false,
      onLocalMediaProgressUpdateListener: null,
      onSleepTimerEndedListener: null,
      onSleepTimerSetListener: null,
      onMediaPlayerChangedListener: null,
      currentEndOfChapterTime: 0,
      serverLibraryItemId: null,
      serverEpisodeId: null
    }
  },
  mixins: [CellularPermissionHelpers],
  computed: {
    bookmarks() {
      if (!this.serverLibraryItemId) return []
      return this.$store.getters['user/getUserBookmarksForItem'](this.serverLibraryItemId)
    },
    currentMediaId() {
      const session = this.currentPlaybackSession
      if (!session) return null
      const libId = session.libraryItemId
      if (!libId) return null
      return session.episodeId ? `${libId}-${session.episodeId}` : libId
    },
    isIos() {
      return this.$platform === 'ios'
    },
    currentPlaybackSession() {
      return this.$store.state.currentPlaybackSession
    },
    // Android: the playing item's id on the server the app is connected to, null if it belongs to another one.
    // One match is enough: a stream can run over the LAN address, and a download can come from another account
    // on the same server.
    sessionServerItemId() {
      const session = this.currentPlaybackSession
      if (this.isIos || !session?.libraryItemId) return null
      const configId = this.$store.getters['user/getServerConnectionConfigId']
      const address = this.$store.getters['user/getServerAddress']
      const isThisServer = (configId && session.serverConnectionConfigId === configId) || (address && session.serverAddress === address)
      return isThisServer ? session.libraryItemId : null
    }
  },
  watch: {
    currentPlaybackSession: 'followPlayingItem',
    // The item was already playing before the app was connected to its server
    sessionServerItemId: 'followPlayingItem'
  },
  methods: {
    // Bookmark/sleep-timer taps on the NanoHive widget can't open these modals
    // directly (RemoteViews has no such capability) — they launch the app via
    // the existing custom-URL-scheme deep link mechanism instead (same one
    // already used for the Cloudflare SSO callback), landing here through the
    // same 'url-open' eventBus event. See NanoHiveMediaPlayerWidget.kt's
    // widgetActionPendingIntent for the native side.
    //
    // play-pause/rewind/fast-forward are Android-only here — on Android those
    // three go through MediaButtonReceiver PendingIntents instead (true
    // background control, no app launch needed). The iOS WidgetKit widget has
    // no equivalent — a widget extension runs in its own process and can't
    // reach this app's live AudioPlayer — so on iOS ALL five widget buttons,
    // including transport controls, launch the app via this same deep link
    // and get handled here. Known parity gap: tapping play/pause on the iOS
    // widget briefly foregrounds the app instead of controlling playback
    // silently in the background.
    onWidgetUrlOpen(url) {
      if (!url || !url.startsWith('audiobookshelf://widget-action')) return
      this.$eventBus.lastUrlOpen = null // handled, so onReady must not replay it
      let type
      try {
        type = new URL(url).searchParams.get('type')
      } catch (e) {
        return
      }
      // Both modals work on the playing session; with none loaded they would open empty
      if (type === 'bookmark') {
        if (this.currentPlaybackSession) this.showBookmarks()
      } else if (type === 'sleep-timer') {
        if (this.currentPlaybackSession) this.showSleepTimer()
      }
      if (type === 'play-pause') this.$refs.audioPlayer?.playPauseClick()
      else if (type === 'rewind') this.$refs.audioPlayer?.jumpBackwards()
      else if (type === 'fast-forward') this.$refs.audioPlayer?.jumpForward()
    },
    // The phone can start something by itself: from the car, with a headset, and the next book of a series.
    // Bookmarks, casting and the way to the item's page have to follow what is playing, not what was opened in
    // the app before.
    followPlayingItem() {
      const session = this.currentPlaybackSession
      if (!session) return
      if (this.isIos) {
        if (session.libraryItemId) this.serverLibraryItemId = session.libraryItemId
        return
      }
      this.serverLibraryItemId = this.sessionServerItemId
      this.serverEpisodeId = (this.sessionServerItemId && session.episodeId) || null
    },
    showBookmarks() {
      this.showBookmarksModal = true
    },
    selectBookmark(bookmark) {
      this.showBookmarksModal = false
      if (!bookmark || isNaN(bookmark.time)) return
      const bookmarkTime = Number(bookmark.time)
      if (this.$refs.audioPlayer) {
        this.$refs.audioPlayer.seek(bookmarkTime)
      }
    },
    showSessionHistory() {
      this.showSessionHistoryModal = true
    },
    // Seeks to the position of the tapped history row. To roll back to where you knew you were still
    // listening, tap the Play row that began that stretch, not the Pause that ended it (which may be
    // well past that if you fell asleep).
    selectSession(session) {
      this.showSessionHistoryModal = false
      if (!session || isNaN(session.startPosition)) return
      if (this.$refs.audioPlayer) {
        this.$refs.audioPlayer.seek(Number(session.startPosition))
      }
    },
    onSleepTimerEnded({ value: currentPosition }) {
      this.isSleepTimerRunning = false
      if (currentPosition) {
        console.log('Sleep Timer Ended Current Position: ' + currentPosition)
      }
    },
    onSleepTimerSet(payload) {
      const { value: sleepTimeRemaining, isAuto } = payload
      console.log('SLEEP TIMER SET', JSON.stringify(payload))
      if (sleepTimeRemaining === 0) {
        console.log('Sleep timer canceled')
        this.isSleepTimerRunning = false
      } else {
        this.isSleepTimerRunning = true
      }

      this.isAutoSleepTimer = !!isAuto
      this.sleepTimeRemaining = sleepTimeRemaining
    },
    showSleepTimer() {
      if (this.$refs.audioPlayer && this.$refs.audioPlayer.currentChapter) {
        this.currentEndOfChapterTime = Math.floor(this.$refs.audioPlayer.currentChapter.end)
      } else {
        this.currentEndOfChapterTime = 0
      }
      this.showSleepTimerModal = true
    },
    async selectSleepTimeout({ time, isChapterTime }) {
      console.log('Setting sleep timer', time, isChapterTime)
      var res = await AbsAudioPlayer.setSleepTimer({ time: String(time), isChapterTime })
      if (!res.success) {
        return this.$toast.error('Sleep timer did not set, invalid time')
      }
    },
    increaseSleepTimer() {
      // Default time to increase = 5 min
      AbsAudioPlayer.increaseSleepTime({ time: '300000' })
    },
    decreaseSleepTimer() {
      AbsAudioPlayer.decreaseSleepTime({ time: '300000' })
    },
    async cancelSleepTimer() {
      console.log('Canceling sleep timer')
      await AbsAudioPlayer.cancelSleepTimer()
    },
    updatePlaybackSpeed(speed) {
      if (this.$refs.audioPlayer) {
        console.log(`[AudioPlayerContainer] Update Playback Speed: ${speed}`)
        this.$refs.audioPlayer.setPlaybackSpeed(speed)
      }
    },
    changePlaybackSpeed(speed) {
      console.log(`[AudioPlayerContainer] Change Playback Speed: ${speed}`)
      this.$store.dispatch('user/updateUserSettings', { playbackRate: speed })
    },
    settingsUpdated(settings) {
      console.log(`[AudioPlayerContainer] Settings Update | PlaybackRate: ${settings.playbackRate}`)
      this.playbackSpeed = settings.playbackRate
      if (this.$refs.audioPlayer && this.$refs.audioPlayer.currentPlaybackRate !== settings.playbackRate) {
        console.log(`[AudioPlayerContainer] PlaybackRate Updated: ${this.playbackSpeed}`)
        this.$refs.audioPlayer.setPlaybackSpeed(this.playbackSpeed)
      }

      // Settings have been loaded (at least once, so it's safe to kickoff onReady)
      if (!this.settingsLoaded) {
        this.settingsLoaded = true
        this.notifyOnReady()
      }
    },
    closeStreamOnly() {
      // If user logs out or disconnects from server and not playing local
      if (this.$refs.audioPlayer && !this.$refs.audioPlayer.isLocalPlayMethod) {
        this.$refs.audioPlayer.closePlayback()
      }
    },
    castLocalItem() {
      if (!this.serverLibraryItemId) {
        this.$toast.error(`Cannot cast locally downloaded media`)
      } else {
        // Change to server library item
        this.playServerLibraryItemAndCast(this.serverLibraryItemId, this.serverEpisodeId)
      }
    },
    playServerLibraryItemAndCast(libraryItemId, episodeId) {
      var playbackRate = 1
      if (this.$refs.audioPlayer) {
        playbackRate = this.$refs.audioPlayer.currentPlaybackRate || 1
      }
      AbsAudioPlayer.prepareLibraryItem({ libraryItemId, episodeId, playWhenReady: false, playbackRate })
        .then((data) => {
          if (data.error) {
            const errorMsg = data.error || 'Failed to play'
            this.$toast.error(errorMsg)
          } else {
            console.log('Library item play response', JSON.stringify(data))
            AbsAudioPlayer.requestSession()
          }
        })
        .catch((error) => {
          console.error('Failed', error)
          this.$toast.error('Failed to play')
        })
    },
    async playLibraryItem(payload) {
      await AbsLogger.info({ tag: 'AudioPlayerContainer', message: `playLibraryItem: Received play request for library item ${payload.libraryItemId} ${payload.episodeId ? `episode ${payload.episodeId}` : ''}` })
      const libraryItemId = payload.libraryItemId
      const episodeId = payload.episodeId
      const startTime = payload.startTime
      const startWhenReady = !payload.paused

      const isLocal = libraryItemId.startsWith('local')
      if (!isLocal) {
        const hasPermission = await this.checkCellularPermission('streaming')
        if (!hasPermission) {
          this.$store.commit('setPlayerDoneStartingPlayback')
          return
        }
      }

      // When playing local library item and can also play this item from the server
      //   then store the server library item id so it can be used if a cast is made
      const serverLibraryItemId = payload.serverLibraryItemId || null
      const serverEpisodeId = payload.serverEpisodeId || null

      if (isLocal && this.$store.state.isCasting) {
        const { value } = await Dialog.confirm({
          title: 'Warning',
          message: `Cannot cast downloaded media items. Confirm to close cast and play on your device.`
        })
        if (!value) {
          this.$store.commit('setPlayerDoneStartingPlayback')
          return
        }
      }

      // if already playing this item then jump to start time
      if (this.$store.getters['getIsMediaStreaming'](libraryItemId, episodeId)) {
        console.log('Already streaming item', startTime)
        if (startTime !== undefined && startTime !== null) {
          // seek to start time
          AbsAudioPlayer.seek({ value: startTime })
        } else if (this.$refs.audioPlayer) {
          this.$refs.audioPlayer.play()
        }
        this.$store.commit('setPlayerDoneStartingPlayback')
        return
      }

      this.serverLibraryItemId = null
      this.serverEpisodeId = null

      let playbackRate = 1
      if (this.$refs.audioPlayer) {
        playbackRate = this.$refs.audioPlayer.currentPlaybackRate || 1
      }

      console.log('Called playLibraryItem', libraryItemId)
      const preparePayload = { libraryItemId, episodeId, playWhenReady: startWhenReady, playbackRate }
      if (startTime !== undefined && startTime !== null) preparePayload.startTime = startTime
      const savedProgress = isLocal ? this.$store.getters['globals/getLocalMediaProgressById'](libraryItemId, episodeId) : null
      this.progressAtPlayTap = isLocal ? { localLibraryItemId: libraryItemId, localEpisodeId: episodeId || null, lastUpdate: savedProgress?.lastUpdate || 0, tappedAt: Date.now() } : null
      AbsAudioPlayer.prepareLibraryItem(preparePayload)
        .then((data) => {
          if (data.error) {
            const errorMsg = data.error || 'Failed to play'
            this.$toast.error(errorMsg)
          } else {
            console.log('Library item play response', JSON.stringify(data))
            if (!libraryItemId.startsWith('local')) {
              this.serverLibraryItemId = libraryItemId
            } else {
              this.serverLibraryItemId = serverLibraryItemId || this.sessionServerItemId
            }
            if (episodeId && !episodeId.startsWith('local')) {
              this.serverEpisodeId = episodeId
            } else {
              this.serverEpisodeId = serverEpisodeId
            }
          }
        })
        .catch((error) => {
          console.error('Failed', error)
          this.$toast.error('Failed to play')
        })
        .finally(() => {
          this.$store.commit('setPlayerDoneStartingPlayback')
        })
    },
    pauseItem() {
      if (this.$refs.audioPlayer && this.$refs.audioPlayer.isPlaying) {
        this.$refs.audioPlayer.pause()
      }
    },
    onLocalMediaProgressUpdate(localMediaProgress) {
      console.log('Got local media progress update', localMediaProgress.progress, JSON.stringify(localMediaProgress))
      this.$store.commit('globals/updateLocalMediaProgress', localMediaProgress)
    },
    onMediaPlayerChanged(data) {
      this.$store.commit('setMediaPlayer', data.value)
    },
    onReady() {
      // The UI is reporting elsewhere we are ready
      this.isReady = true
      this.notifyOnReady()

      // A widget button tapped while the app was closed launched it with this URL before this
      // component existed; handle it now that the UI (and any restored session) is up
      const pendingUrl = this.$eventBus.lastUrlOpen
      this.$eventBus.lastUrlOpen = null
      if (pendingUrl) setTimeout(() => this.onWidgetUrlOpen(pendingUrl), 500)
    },
    notifyOnReady() {
      // TODO: was used on iOS to open last played media. May be removed
      if (!this.isIos) return

      // If settings aren't loaded yet, native player will receive incorrect settings
      console.log('Notify on ready... settingsLoaded:', this.settingsLoaded, 'isReady:', this.isReady)
      if (this.settingsLoaded && this.isReady && this.$store.state.isFirstAudioLoad) {
        this.$store.commit('setIsFirstAudioLoad', false) // Only run this once on app launch
        AbsAudioPlayer.onReady()
      }
    },
    playbackTimeUpdate(currentTime) {
      // Another device keeps listening while the question is open: its buttons have to do what they say
      if (this.showServerPositionModal) return
      this.$refs.audioPlayer?.seek(currentTime)
    },
    /**
     * Fetch the current user's media progress from the server for a given library item / episode.
     * Returns the server media progress object, or null if the request fails, times out, or the
     * response doesn't match the requested library item.
     *
     * The audio player's loading state is shown while the request is in flight so the user
     * doesn't tap play before we have a chance to update the timestamps. The request timeout
     * is 7 seconds so a slow/unresponsive server doesn't block the user for long.
     */
    async getServerMediaProgressForCurrentSession() {
      if (!this.$store.state.user.user || !this.$store.state.networkConnected) return null
      const libraryItemId = this.currentPlaybackSession?.libraryItemId
      const episodeId = this.currentPlaybackSession?.episodeId
      if (!libraryItemId) return null

      // Downloaded book: nothing to wait for. The check still runs quietly in the background (it never seeks
      // while playing) but never shows the spinner or blocks the play button.
      const isLocalPlay = this.currentPlaybackSession?.playMethod === this.$constants.PlayMethod.LOCAL

      if (this.$refs.audioPlayer?.isCheckingServerProgress || this.checkingServerProgressQuietly) {
        console.log('[AudioPlayerContainer] getServerMediaProgressForCurrentSession: already checking server progress')
        return null
      }

      const url = episodeId ? `/api/me/progress/${libraryItemId}/${episodeId}` : `/api/me/progress/${libraryItemId}`

      if (isLocalPlay) this.checkingServerProgressQuietly = true
      else this.$refs.audioPlayer?.setIsCheckingServerProgress(true)
      try {
        // The native timeouts only cover the request itself. The Cloudflare session check and token refresh
        // that run before it have no cap, so in a dead zone the play button could spin for a long time.
        // Cap the whole thing so the player is never held up for more than 7 seconds.
        let timer = null
        const timeout = new Promise((resolve) => {
          timer = setTimeout(() => resolve('timeout'), 7000)
        })
        const data = await Promise.race([this.$nativeHttp.get(url, { connectTimeout: 7000, readTimeout: 7000 }), timeout]).finally(() => clearTimeout(timer))
        if (data === 'timeout') {
          console.warn('[AudioPlayerContainer] Server progress check timed out')
          return null
        }
        if (!data || data.libraryItemId !== libraryItemId) return null
        return data
      } catch (error) {
        console.error('[AudioPlayerContainer] Failed to get server media progress', error)
        return null
      } finally {
        this.checkingServerProgressQuietly = false
        this.$refs.audioPlayer?.setIsCheckingServerProgress(false)
      }
    },
    /**
     * A downloaded book can be played the moment the app opens, without waiting for the server. Once playback
     * has started, quietly ask the server where this book is. If another device moved it by more than 10 seconds
     * since this phone last updated, pause and let the user choose which position to keep.
     * Runs once per session each time the app comes to the front.
     */
    async onPlayStarted(startPosition) {
      this.serverPositionAskedFor = null // playing on from here is an answer as well
      const session = this.currentPlaybackSession
      if (!session || session.playMethod !== this.$constants.PlayMethod.LOCAL) return
      if (this.serverPositionCheckedFor === session.id) return
      this.serverPositionCheckedFor = session.id

      // Snapshot before playback autosaves bump the local last-update time
      const localLastUpdate = this.localLastUpdateFor(session)

      const serverProgress = await this.getServerMediaProgressForCurrentSession()
      if (!serverProgress || this.currentPlaybackSession?.id !== session.id) return

      // The position the screen reports can be old: when the audio kept playing in the background or in the
      // car, the screen stopped updating and only catches up when the app comes to the front. That old value
      // made the phone's own sync, sent seconds earlier, look like a change from another device. Ask the
      // player itself where it is.
      let phonePosition = startPosition
      try {
        const now = await AbsAudioPlayer.getCurrentTime()
        if (now && typeof now.value === 'number' && now.value > 0) phonePosition = now.value
      } catch (e) {}
      if (this.currentPlaybackSession?.id !== session.id) return

      // Only a server that is AHEAD of the phone is a conflict. A phone that is ahead has simply listened
      // since the last sync (every 15 s, which is 18 s of a book at 1.2x), and its next sync updates the server.
      const difference = (serverProgress.currentTime || 0) - phonePosition
      if (difference <= 10) return
      // A server that is simply behind (this phone has the newer listening) is not a conflict
      if ((serverProgress.lastUpdate || 0) <= localLastUpdate) return

      console.log('[AudioPlayerContainer] server position differs from start position', serverProgress.currentTime, 'vs', phonePosition)
      // Both timestamps go to the in-app logs, so an unexpected prompt can be traced to what was stale
      AbsLogger.info({
        tag: 'serverposition',
        message: `Position prompt shown: phone ${Math.round(phonePosition)}s (screen said ${Math.round(startPosition)}s), server ${Math.round(serverProgress.currentTime || 0)}s (phone is ${Math.round(phonePosition - (serverProgress.currentTime || 0))}s from the server). Server progress last updated ${new Date(serverProgress.lastUpdate).toISOString()}, this phone's saved progress last updated ${localLastUpdate ? new Date(localLastUpdate).toISOString() : 'never'} (item ${session.libraryItemId})`
      })
      this.$refs.audioPlayer?.pauseWithoutSync()
      this.serverPositionPrompt = { serverTime: serverProgress.currentTime || 0, startTime: phonePosition, serverUpdatedAt: serverProgress.lastUpdate || 0, mediaProgress: serverProgress }
      this.serverPositionAskedFor = session.id
      this.showServerPositionModal = true
    },
    /**
     * How old this phone's own position is in the downloaded item that just started. Right after a tap on Play
     * that is the position the player opened with. The saved one can already be newer: a sync may have replaced it
     * with the server's in the meantime, and comparing with that would hide that the player is at the old spot.
     */
    localLastUpdateFor(session) {
      const tap = this.progressAtPlayTap
      this.progressAtPlayTap = null
      const isSameItem = !!tap && tap.localLibraryItemId === session.localLibraryItem?.id && tap.localEpisodeId === (session.localEpisodeId || null)
      if (isSameItem && Date.now() - tap.tappedAt < 60000) return tap.lastUpdate
      return this.getLocalMediaProgressForCurrentSession()?.lastUpdate || 0
    },
    async useServerPosition() {
      this.showServerPositionModal = false
      const { serverTime, mediaProgress } = this.serverPositionPrompt
      const localProgress = this.getLocalMediaProgressForCurrentSession()
      this.$refs.audioPlayer?.seek(serverTime)
      this.$refs.audioPlayer?.play()
      if (localProgress && mediaProgress) await this.syncServerMediaProgressWithLocalMediaProgress(localProgress.id, mediaProgress)
    },
    keepMyPosition() {
      this.showServerPositionModal = false
      this.$refs.audioPlayer?.play()
    },
    getLocalMediaProgressForCurrentSession() {
      if (!this.currentPlaybackSession) return null
      return this.$store.getters['globals/getLocalMediaProgressById'](this.currentPlaybackSession.localLibraryItem?.id, this.currentPlaybackSession.localEpisodeId)
    },
    /**
     * Sync the server media progress with the local media progress
     */
    async syncServerMediaProgressWithLocalMediaProgress(localMediaProgressId, serverMediaProgress) {
      try {
        const newLocalMediaProgress = await this.$db.syncServerMediaProgressWithLocalMediaProgress({
          localMediaProgressId,
          mediaProgress: serverMediaProgress
        })
        if (newLocalMediaProgress?.id) {
          this.$store.commit('globals/updateLocalMediaProgress', newLocalMediaProgress)
        }
      } catch (error) {
        console.error('[AudioPlayerContainer] Failed to sync server progress with local media progress', error)
      }
    },
    /**
     * Check if the server media progress is more recent than the local media progress and sync if so
     */
    async checkSyncServerProgressWithLocalProgress(localMediaProgress) {
      if (!localMediaProgress) return
      console.log('[AudioPlayerContainer] checkSyncServerProgressWithLocalProgress: checking server media progress for local media item open in player')
      const serverMediaProgress = await this.getServerMediaProgressForCurrentSession()
      if (!serverMediaProgress) return

      // Position-based, not lastUpdate-based: lastUpdate alone can't tell
      // "server genuinely has newer progress" apart from "this device has
      // simply been actively playing from an already-stale resume point,"
      // which keeps bumping local's lastUpdate every autosave tick without
      // its position ever catching up to what the server actually knows.
      // Only pull server's data in when it's actually further along (or
      // finished) than what's playing locally — never on timestamp alone.
      const serverIsFurther = (serverMediaProgress.isFinished && !localMediaProgress.isFinished) || (!localMediaProgress.isFinished && (serverMediaProgress.currentTime || 0) > (localMediaProgress.currentTime || 0))
      if (!serverIsFurther) return

      console.log('[AudioPlayerContainer] checkSyncServerProgressWithLocalProgress: server progress is further along than local progress. Server current time:', serverMediaProgress.currentTime, 'vs local', localMediaProgress.currentTime)
      if (!this.$refs.audioPlayer?.isPlaying && serverMediaProgress.currentTime !== localMediaProgress.currentTime) {
        // Use seek() so the native audio player's current session is updated
        this.$refs.audioPlayer.seek(serverMediaProgress.currentTime)
      }

      await this.syncServerMediaProgressWithLocalMediaProgress(localMediaProgress.id, serverMediaProgress)
    },
    /**
     * When socket is reconnected after a delay, if a local media item is open in the player (paused)
     * we fetch the server media progress and sync it if it is more recent than the local progress
     *
     * If there is no socket connection we may have missed external progress updates
     */
    async socketReconnected() {
      if (!this.currentPlaybackSession) return
      if (this.serverPositionAskedFor === this.currentPlaybackSession.id) return
      // dont update timestamps if player is playing
      if (this.$refs.audioPlayer?.isPlaying) return

      if (this.$refs.audioPlayer.isLocalPlayMethod) {
        const localMediaProgress = this.getLocalMediaProgressForCurrentSession()
        if (!localMediaProgress) {
          console.error('[AudioPlayerContainer] socket reconnected: Local media progress not found')
          return
        }

        await this.checkSyncServerProgressWithLocalProgress(localMediaProgress)
      }
    },
    /**
     * When device re-gains focus then refresh the timestamps in the audio player
     * if local item is open then fetch the server media progress and update if more recent
     */
    async deviceFocused(hasFocus) {
      // The question is still open, or it was closed without an answer. This phone's position stays until the book
      // plays on, and the newer one stays on the server.
      if (this.currentPlaybackSession && this.serverPositionAskedFor === this.currentPlaybackSession.id) return
      if (hasFocus) this.serverPositionCheckedFor = null
      if (!this.currentPlaybackSession || !hasFocus) return
      // dont update timestamps if player is playing
      if (this.$refs.audioPlayer?.isPlaying) return

      if (this.$refs.audioPlayer.isLocalPlayMethod) {
        const localMediaProgress = this.getLocalMediaProgressForCurrentSession()
        if (!localMediaProgress) {
          console.error('[AudioPlayerContainer] device visibility: Local media progress not found')
          return
        }

        console.log('[AudioPlayerContainer] device visibility: found local media progress', localMediaProgress.currentTime, 'last time in player is', this.currentTime)
        this.$refs.audioPlayer.currentTime = localMediaProgress.currentTime
        this.$refs.audioPlayer.timeupdate()

        await this.checkSyncServerProgressWithLocalProgress(localMediaProgress)
      } else {
        // server item so fetch server media progress and update player time
        console.log('[AudioPlayerContainer] device visibility: checking server media progress for server media item open in player')
        const data = await this.getServerMediaProgressForCurrentSession()
        if (!data) return
        if (!this.$refs.audioPlayer?.isPlaying) {
          console.log('[AudioPlayerContainer] device visibility: got server media progress', data.currentTime, 'last time in player is', this.currentTime)
          // Only seek if the difference is greater than 1 second
          if (Math.abs(data.currentTime - this.currentTime) > 1) {
            // Use seek() so the native audio player's current session is updated
            this.$refs.audioPlayer.seek(data.currentTime)
          }
        }
      }
    }
  },
  async mounted() {
    this.onLocalMediaProgressUpdateListener = await AbsAudioPlayer.addListener('onLocalMediaProgressUpdate', this.onLocalMediaProgressUpdate)
    this.onSleepTimerEndedListener = await AbsAudioPlayer.addListener('onSleepTimerEnded', this.onSleepTimerEnded)
    this.onSleepTimerSetListener = await AbsAudioPlayer.addListener('onSleepTimerSet', this.onSleepTimerSet)
    this.onMediaPlayerChangedListener = await AbsAudioPlayer.addListener('onMediaPlayerChanged', this.onMediaPlayerChanged)

    this.playbackSpeed = this.$store.getters['user/getUserSetting']('playbackRate')
    console.log(`[AudioPlayerContainer] Init Playback Speed: ${this.playbackSpeed}`)

    this.$eventBus.$on('abs-ui-ready', this.onReady)
    this.$eventBus.$on('play-item', this.playLibraryItem)
    this.$eventBus.$on('pause-item', this.pauseItem)
    this.$eventBus.$on('close-stream', this.closeStreamOnly)
    this.$eventBus.$on('cast-local-item', this.castLocalItem)
    this.$eventBus.$on('user-settings', this.settingsUpdated)
    this.$eventBus.$on('playback-time-update', this.playbackTimeUpdate)
    this.$eventBus.$on('device-focus-update', this.deviceFocused)
    this.$eventBus.$on('socket-reconnected', this.socketReconnected)
    this.$eventBus.$on('url-open', this.onWidgetUrlOpen)
  },
  beforeDestroy() {
    this.onLocalMediaProgressUpdateListener?.remove()
    this.onSleepTimerEndedListener?.remove()
    this.onSleepTimerSetListener?.remove()
    this.onMediaPlayerChangedListener?.remove()

    this.$eventBus.$off('abs-ui-ready', this.onReady)
    this.$eventBus.$off('play-item', this.playLibraryItem)
    this.$eventBus.$off('pause-item', this.pauseItem)
    this.$eventBus.$off('close-stream', this.closeStreamOnly)
    this.$eventBus.$off('cast-local-item', this.castLocalItem)
    this.$eventBus.$off('user-settings', this.settingsUpdated)
    this.$eventBus.$off('playback-time-update', this.playbackTimeUpdate)
    this.$eventBus.$off('device-focus-update', this.deviceFocused)
    this.$eventBus.$off('socket-reconnected', this.socketReconnected)
    this.$eventBus.$off('url-open', this.onWidgetUrlOpen)
  }
}
</script>
