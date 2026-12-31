<script>
import Official from '@/components/app/AudioPlayer.vue'
import WrappingMarquee from '@/assets/WrappingMarquee.js'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: (vm) => (vm.showFullscreen ? 'player-full' : 'player-mini'),
  only: ['player-mini', 'player-full'],
  popups: true,
  uses: ['playbackSession', 'showFullscreen', 'isPodcast', 'mediaMetadata', 'authorName', 'libraryItem', 'localLibraryItemCoverSrc', 'chapters', 'currentChapter', 'nextChapter', 'currentTime', 'totalDuration', 'bufferedTime', 'currentPlaybackRate', 'isPlaying', 'showLoadingState', 'seekLoading', 'playerSettings', 'syncStatus', 'bookmarks', 'serverLibraryItemId', 'sleepTimerRunning', 'sleepTimeRemaining', 'jumpBackwardsTime', 'jumpForwardTime', 'isDirectPlayMethod', 'isLocalPlayMethod', 'showCastBtn', 'isCasting', 'mediaId', 'playPauseClick', 'jumpBackwards', 'jumpForward', 'jumpChapterStart', 'jumpNextChapter', 'seek', 'expandToFullscreen', 'collapseFullscreen', 'castClick', 'clickTitleAndAuthor', 'clickChaptersBtn', 'clickMenuAction', 'showMoreMenuDialog', 'showSyncsFailedDialog', 'titleMarquee', 'title', 'measureAndUpdateTrackWidth', 'timeupdate', 'updateTimestamp', 'updateTrack', 'updateReadyTrack', 'updateUseChapterTrack', 'savePlayerSettings'],
  shown: (vm) => !!vm.playbackSession,
  facts: {
    kind: (vm) => (vm.isPodcast ? 'podcast' : 'book'),
    title: (vm) => vm.playbackSession?.displayTitle || vm.mediaMetadata?.title || '',
    author: (vm) => vm.authorName || '',
    cover: (vm) => vm.localLibraryItemCoverSrc || vm.$store.getters['globals/getLibraryItemCoverSrc'](vm.libraryItem) || '',
    chapter: ({ currentChapter: c, chapters }) => (c ? { number: chapters.findIndex(({ start }) => start === c.start) + 1, title: c.title, start: c.start, end: c.end } : null),
    chapters: (vm) => vm.chapters.length,
    hasNext: (vm) => !!vm.nextChapter,
    position: (vm) => vm.currentTime,
    length: (vm) => vm.totalDuration,
    buffered: (vm) => vm.bufferedTime,
    speed: (vm) => vm.currentPlaybackRate,
    playing: (vm) => vm.isPlaying,
    waiting: (vm) => vm.showLoadingState || vm.seekLoading,
    locked: (vm) => vm.playerSettings.lockUi,
    barShows: (vm) => (vm.playerSettings.useChapterTrack ? 'chapter' : 'book'),
    bothBars: (vm) => vm.playerSettings.useChapterTrack && vm.playerSettings.useTotalTrack,
    timesFollowSpeed: (vm) => vm.playerSettings.scaleElapsedTimeBySpeed,
    syncFailed: (vm) => vm.syncStatus === vm.$constants.SyncStatus.FAILED,
    bookmarks: (vm) => (vm.isPodcast || !vm.serverLibraryItemId ? null : vm.bookmarks.length),
    sleepLeft: (vm) => (vm.sleepTimerRunning ? vm.sleepTimeRemaining || 0 : null),
    backSeconds: (vm) => vm.jumpBackwardsTime,
    forwardSeconds: (vm) => vm.jumpForwardTime,
    from: (vm) => (vm.isLocalPlayMethod ? 'phone' : vm.isDirectPlayMethod ? 'server' : 'converted'),
    canCast: (vm) => vm.showCastBtn,
    casting: (vm) => vm.isCasting,
    hasHistoryPage: (vm) => !vm.isPodcast && !!vm.mediaId,
    // There is only ever one at the same second
    marks: (vm) => (vm.isPodcast ? [] : vm.bookmarks.map(({ time }) => ({ id: time, time })))
  },
  act: (vm) => ({
    playPause: () => vm.playPauseClick(),
    jumpBack: () => vm.jumpBackwards(),
    jumpForward: () => vm.jumpForward(),
    openFull: () => vm.expandToFullscreen(),
    showBookmarks: () => vm.$emit('showBookmarks'),
    showSleepTimer: () => vm.$emit('showSleepTimer'),
    explainSync: () => vm.showSyncsFailedDialog(),
    // The big player
    collapse: () => vm.collapseFullscreen(),
    seek: (seconds) => Number.isFinite(seconds) && vm.seek(Math.min(vm.totalDuration, Math.max(0, seconds))),
    previousChapter: () => vm.jumpChapterStart(),
    nextChapter: () => vm.jumpNextChapter(),
    openBook: () => vm.clickTitleAndAuthor(),
    showChapters: () => vm.clickChaptersBtn(),
    showSpeed: () => vm.$emit('selectPlaybackSpeed'),
    showHistory: () => vm.$emit('showSessionHistory'),
    cast: () => vm.castClick(),
    // The menu of the big player, one by one
    showOptions: () => (vm.showMoreMenuDialog = true),
    lock: () => vm.clickMenuAction('lock'),
    chapterBar: () => vm.clickMenuAction('chapter_track'),
    bookBar: () => vm.clickMenuAction('total_track'),
    // Both of them at once, for a theme that has room for one bar only
    async showOnBar(what) {
      await vm.$hapticsImpact()
      Object.assign(vm.playerSettings, { useChapterTrack: what === 'chapter', useTotalTrack: what !== 'chapter' })
      vm.updateTimestamp()
      vm.updateTrack()
      vm.updateReadyTrack()
      vm.updateUseChapterTrack()
      vm.savePlayerSettings()
    },
    timesFollowSpeed: () => vm.clickMenuAction('scale_elapsed_time'),
    openHistoryPage: () => vm.clickMenuAction('history'),
    close: () => vm.clickMenuAction('close')
  }),
  // The player writes the times and the bar straight to the page, and stops reporting the time when they are missing
  standIns: { titlewrapper: '<div><p></p></div>', currentTimestamp: '<p></p>', track: '<div></div>', readyTrack: '<div></div>', bufferedTrack: '<div></div>', playedTrack: '<div></div>', trackCursor: '<div></div>' },
  quiet: ['touchstart', 'touchend', 'touchmove'],
  // The scrolling title still holds the old page element, so it needs a new start
  back(vm) {
    if (!vm.playbackSession) return
    vm.titleMarquee?.reset()
    vm.titleMarquee = new WrappingMarquee(vm.$refs.titlewrapper)
    vm.titleMarquee.init(vm.title)
    vm.measureAndUpdateTrackWidth()
    vm.timeupdate()
  }
})
</script>
