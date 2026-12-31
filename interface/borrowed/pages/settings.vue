<script>
import Official from '@/pages/settings.vue'
import LengthModal from '@/components/modals/SleepTimerLengthModal.vue'
import { borrow } from '@/interface/loader/borrow'
import { activeId, featuresOn, hasOwnColors, look, themeList, use } from '@/interface/loader/themes'

const android = (vm) => !vm.isiOS
const auto = (vm) => vm.settings.autoSleepTimer
const minutes = LengthModal.computed.timeouts()
async function pickInterface(vm, id) {
  await vm.$hapticsImpact()
  await use(id)
}

/* Every setting of the page, in the order it has there: how it is called, what it is now, and what the page does when it changes.
     on, flip      for a switch
     menu, items   for a list to pick from: its name in the app, and what is in it. set: when picking does something else
     shown, idle   when it is there, and when it changes nothing
     more          the page about it, the same that the page's own explanation leads to */
const SETTINGS = [
  { id: 'interface', group: 'look', label: 'LabelInterface', items: () => themeList().map(({ id, name }) => ({ value: id, text: name })), now: activeId, set: pickInterface },
  { id: 'theme', group: 'look', label: 'LabelTheme', menu: 'theme', items: (vm) => vm.themeOptionItems, now: (vm) => vm.theme, idle: () => hasOwnColors() },
  { id: 'launcherIcon', group: 'look', label: 'LabelAppIcon', items: (vm) => vm.launcherIconItems, now: (vm) => vm.launcherIcon, picture: (id) => `/launcher-icons/${id}.png`, set: (vm, id) => vm.setLauncherIcon(id), shown: (vm) => vm.isAndroid },
  { id: 'bookshelfView', group: 'look', label: 'LabelUseBookshelfView', on: (vm) => vm.enableBookshelfView, flip: (vm) => vm.toggleEnableAltView(), idle: () => !!look('plainShelves') },
  { id: 'lockOrientation', group: 'look', label: 'LabelLockOrientation', on: (vm) => vm.lockCurrentOrientation, flip: (vm) => vm.toggleLockOrientation(), shown: android },
  { id: 'hapticFeedback', group: 'look', label: 'LabelHapticFeedback', menu: 'hapticFeedback', items: (vm) => vm.hapticFeedbackItems, now: (vm) => vm.settings.hapticFeedback },
  { id: 'language', group: 'look', label: 'LabelLanguage', menu: 'language', items: (vm) => vm.languageOptionItems, now: (vm) => vm.settings.languageCode },
  { id: 'jumpBackwards', group: 'playback', label: 'LabelJumpBackwardsTime', menu: 'jumpBackwards', items: (vm) => vm.jumpBackwardsSecondsOptions.map((value) => ({ value, text: vm.getJumpLabel(value) })), now: (vm) => vm.settings.jumpBackwardsTime },
  { id: 'jumpForward', group: 'playback', label: 'LabelJumpForwardsTime', menu: 'jumpForward', items: (vm) => vm.jumpForwardSecondsOptions.map((value) => ({ value, text: vm.getJumpLabel(value) })), now: (vm) => vm.settings.jumpForwardTime },
  { id: 'disableAutoRewind', group: 'playback', label: 'LabelDisableAutoRewind', on: (vm) => vm.settings.disableAutoRewind, flip: (vm) => vm.toggleDisableAutoRewind() },
  { id: 'mp3IndexSeeking', group: 'playback', label: 'LabelEnableMp3IndexSeeking', help: 'enableMp3IndexSeeking', more: 'https://exoplayer.dev/troubleshooting.html#why-is-seeking-inaccurate-in-some-mp3-files', explain: (vm) => vm.showConfirmMp3IndexSeeking(), on: (vm) => vm.settings.enableMp3IndexSeeking, flip: (vm) => vm.toggleEnableMp3IndexSeeking(), shown: android },
  { id: 'seekOnMediaControls', group: 'playback', label: 'LabelAllowSeekingOnMediaControls', on: (vm) => vm.settings.allowSeekingOnMediaControls, flip: (vm) => vm.toggleAllowSeekingOnMediaControls() },
  { id: 'disableShakeToReset', group: 'sleep', label: 'LabelDisableShakeToReset', help: 'disableShakeToResetSleepTimer', on: (vm) => vm.settings.disableShakeToResetSleepTimer, flip: (vm) => vm.toggleDisableShakeToResetSleepTimer(), shown: android },
  { id: 'shakeSensitivity', group: 'sleep', label: 'LabelShakeSensitivity', menu: 'shakeSensitivity', items: (vm) => vm.shakeSensitivityItems, now: (vm) => vm.settings.shakeSensitivity, shown: (vm) => android(vm) && !vm.settings.disableShakeToResetSleepTimer },
  { id: 'disableFadeOut', group: 'sleep', label: 'LabelDisableAudioFadeOut', help: 'disableSleepTimerFadeOut', on: (vm) => vm.settings.disableSleepTimerFadeOut, flip: (vm) => vm.toggleDisableSleepTimerFadeOut() },
  { id: 'disableVibrateOnReset', group: 'sleep', label: 'LabelDisableVibrateOnReset', help: 'disableSleepTimerResetFeedback', on: (vm) => vm.settings.disableSleepTimerResetFeedback, flip: (vm) => vm.toggleDisableSleepTimerResetFeedback(), shown: android },
  { id: 'almostDoneChime', group: 'sleep', label: 'LabelSleepTimerAlmostDoneChime', help: 'enableSleepTimerAlmostDoneChime', on: (vm) => vm.settings.enableSleepTimerAlmostDoneChime, flip: (vm) => vm.toggleSleepTimerAlmostDoneChime(), shown: android },
  { id: 'autoSleepTimer', group: 'sleep', label: 'LabelAutoSleepTimer', help: 'autoSleepTimer', on: auto, flip: (vm) => vm.toggleAutoSleepTimer(), shown: android },
  { id: 'autoSleepStart', group: 'sleep', label: 'LabelStartTime', time: 'autoSleepTimerStartTime', shown: auto },
  { id: 'autoSleepEnd', group: 'sleep', label: 'LabelEndTime', time: 'autoSleepTimerEndTime', shown: auto },
  { id: 'autoSleepLength', group: 'sleep', label: 'LabelSleepTimer', minutes: (vm) => vm.settings.sleepTimerLength, text: (vm) => vm.sleepTimerLengthOption, save: (vm, length) => vm.sleepTimerLengthModalSelection(length), chapter: true, shown: auto },
  { id: 'autoSleepRewind', group: 'sleep', label: 'LabelAutoSleepTimerAutoRewind', help: 'autoSleepTimerAutoRewind', on: (vm) => vm.settings.autoSleepTimerAutoRewind, flip: (vm) => vm.toggleAutoSleepTimerAutoRewind(), shown: auto },
  { id: 'autoSleepRewindLength', group: 'sleep', label: 'LabelAutoRewindTime', minutes: (vm) => vm.settings.autoSleepTimerAutoRewindTime, text: (vm) => vm.autoSleepTimerRewindLengthOption, save: (vm, length) => vm.showAutoSleepTimerRewindLengthModalSelection(length), shown: (vm) => vm.settings.autoSleepTimerAutoRewind },
  { id: 'downloadCellular', group: 'data', label: 'LabelDownloadUsingCellular', menu: 'downloadUsingCellular', items: (vm) => vm.downloadUsingCellularItems, now: (vm) => vm.settings.downloadUsingCellular },
  { id: 'streamCellular', group: 'data', label: 'LabelStreamingUsingCellular', menu: 'streamingUsingCellular', items: (vm) => vm.streamingUsingCellularItems, now: (vm) => vm.settings.streamingUsingCellular },
  { id: 'carLimit', group: 'car', label: 'LabelAndroidAutoBrowseLimitForGrouping', help: 'androidAutoBrowseLimitForGrouping', number: 'androidAutoBrowseLimitForGrouping', from: 30, to: 1000, shown: android },
  { id: 'carSeriesOrder', group: 'car', label: 'LabelAndroidAutoBrowseSeriesSequenceOrder', menu: 'androidAutoBrowseSeriesSequenceOrder', items: (vm) => vm.androidAutoBrowseSeriesSequenceOrderItems, now: (vm) => vm.settings.androidAutoBrowseSeriesSequenceOrder, shown: android },
  // The only one the app has no translation for
  { id: 'updateChecks', group: 'updates', name: 'Check for app updates', on: (vm) => vm.cfztUpdateChecksEnabled, flip: (vm) => vm.toggleCfztUpdateChecks(), shown: android }
]
const byId = (id) => SETTINGS.find((one) => one.id === id)
const none = { value: '', valueName: '', on: false, choices: [], choiceNames: [], pictures: [], from: null, to: null }

// What it is now, by the kind of setting it is
function now(vm, one) {
  if (one.on) return { kind: 'switch', value: String(!!one.on(vm)), on: !!one.on(vm) }
  if (one.time) return { kind: 'time', value: vm.settings[one.time] || '', valueName: vm.settings[one.time] || '' }
  if (one.number) return { kind: 'number', value: String(vm.settings[one.number] ?? ''), valueName: String(vm.settings[one.number] ?? ''), from: one.from, to: one.to }
  if (one.minutes) {
    const choices = [...minutes, ...(one.chapter ? [0] : [])]
    return { kind: 'minutes', value: String((one.minutes(vm) || 0) / 60000), valueName: one.text(vm), from: 1, choices: choices.map(String), choiceNames: choices.map((n) => (n ? `${n} min` : vm.$strings.LabelEndOfChapter)) }
  }
  const items = one.items(vm)
  return { kind: 'choice', value: String(one.now(vm)), valueName: items.find(({ value }) => value === one.now(vm))?.text || '', choices: items.map(({ value }) => String(value)), choiceNames: items.map(({ text }) => text), pictures: one.picture ? items.map(({ value }) => one.picture(value)) : [] }
}

// The same the page does when you change it there
function change(vm, one, value) {
  if (one.on) return String(!!one.on(vm)) !== value && one.flip(vm)
  if (one.minutes) return Number(value) >= (one.chapter ? 0 : 1) && one.save(vm, Math.round(Number(value)) * 60000)
  if (one.time) {
    if (!value) return
    vm.settings[one.time] = value
    return vm.autoSleepTimerTimeUpdated(value)
  }
  if (one.number) {
    const wanted = Math.round(Number(value))
    if (!wanted) return
    vm.settings[one.number] = Math.min(one.to, Math.max(one.from, wanted))
    return vm.androidAutoBrowseLimitForGroupingUpdated(vm.settings[one.number])
  }
  const picked = one.items(vm).find((item) => String(item.value) === value)
  if (!picked) return
  if (one.set) return one.set(vm, picked.value)
  vm.moreMenuSetting = one.menu
  vm.clickMenuAction(picked.value)
}

export default borrow(Official, {
  part: 'settings-page',
  screen: true,
  popups: true,
  holder: { class: 'theme-screen' },
  uses: [
    'loading', 'settings', 'theme', 'launcherIcon', 'lockCurrentOrientation', 'cfztUpdateChecksEnabled', 'settingInfo', 'moreMenuSetting', 'enableBookshelfView', 'isiOS', 'isAndroid',
    'launcherIconItems', 'themeOptionItems', 'hapticFeedbackItems', 'languageOptionItems', 'shakeSensitivityItems', 'downloadUsingCellularItems', 'streamingUsingCellularItems', 'androidAutoBrowseSeriesSequenceOrderItems', 'jumpForwardSecondsOptions', 'jumpBackwardsSecondsOptions', 'sleepTimerLengthOption', 'autoSleepTimerRewindLengthOption',
    'disableAutoRewind', 'allowSeekingOnMediaControls', 'jumpForwardTime', 'jumpBackwardsTime', 'enableMp3IndexSeeking', 'disableShakeToResetSleepTimer', 'shakeSensitivity', 'hapticFeedback', 'autoSleepTimer', 'autoSleepTimerStartTime', 'autoSleepTimerEndTime', 'sleepTimerLength', 'disableSleepTimerFadeOut', 'disableSleepTimerResetFeedback', 'enableSleepTimerAlmostDoneChime', 'autoSleepTimerAutoRewind', 'autoSleepTimerAutoRewindTime', 'languageCode', 'downloadUsingCellular', 'streamingUsingCellular', 'androidAutoBrowseLimitForGrouping', 'androidAutoBrowseSeriesSequenceOrder',
    'clickMenuAction', 'openReleasesPage', 'setLauncherIcon', 'toggleEnableAltView', 'toggleLockOrientation', 'toggleDisableAutoRewind', 'toggleEnableMp3IndexSeeking', 'toggleAllowSeekingOnMediaControls', 'toggleDisableShakeToResetSleepTimer', 'toggleDisableSleepTimerFadeOut', 'toggleDisableSleepTimerResetFeedback', 'toggleSleepTimerAlmostDoneChime', 'toggleAutoSleepTimer', 'toggleAutoSleepTimerAutoRewind', 'toggleCfztUpdateChecks', 'autoSleepTimerTimeUpdated', 'androidAutoBrowseLimitForGroupingUpdated', 'sleepTimerLengthModalSelection', 'showAutoSleepTimerRewindLengthModalSelection', 'showInfo', 'showConfirmMp3IndexSeeking', 'getJumpLabel'
  ],
  facts: {
    loading: (vm) => vm.loading,
    nanohive: () => featuresOn(),
    // Only Android has files there
    hasUpdatesPage: android,
    settings: (vm) =>
      SETTINGS.filter(({ shown }) => !shown || shown(vm)).map((one) => ({
        id: one.id,
        group: one.group,
        name: one.name || vm.$strings[one.label],
        help: one.help ? vm.settingInfo[one.help].message : '',
        more: !!one.more,
        ...none,
        ...now(vm, one),
        idle: !!one.idle?.()
      }))
  },
  act: (vm) => ({
    toggle: (id) => byId(id).flip(vm),
    set: (id, value) => change(vm, byId(id), String(value)),
    explain: (id) => (byId(id).explain ? byId(id).explain(vm) : vm.showInfo(byId(id).help)),
    readMore: (id) => byId(id).more && window.open(byId(id).more, '_blank'),
    openUpdatesPage: () => vm.openReleasesPage(),
    customize: () => vm.$router.push('/settings-nanohive')
  })
})
</script>
