import { Directory, Filesystem } from '@capacitor/filesystem'
import { app } from './app'
import { chosenSites, logoOf, SITES } from './lookup'
import { ratingsOnFor } from './ratings'
import { SHELVES } from './shelves'

/* The settings of NanoHive's features. They are shared by all themes and saved on this phone, for each user (nhSettings). What
   belongs to one theme's look is not here: a theme lists those under "options" in its theme.json, and shows them itself.

   An admin can also save the own settings as the starting point for everyone, and switch some features off for everyone. */

// Each: its key in nhSettings, where it belongs, the app's text for it, and what it can be. Nothing said means yes or no
const SETTINGS = [
  { id: 'nhServerMode', group: 'server', text: 'HeaderNhServerFeatures', help: 'LabelNhServerFeaturesHelp', choices: { auto: 'LabelNhServerModeAuto', show: 'LabelNhServerModeShow', hide: 'LabelNhServerModeHide' } },
  { id: 'useServerLogo', group: 'logo', text: 'LabelNhUseServerLogo', help: 'LabelNhUseServerLogoHelp', server: true },
  { id: 'showHeroCarousel', group: 'home', text: 'LabelNhHomeCarousel', lock: 'lockHeroCarousel' },
  { id: 'continueReadingMode', group: 'home', text: 'LabelNhContinueReadingShelf', choices: { combine: 'LabelNhContinueReadingCombine', separate: 'LabelNhContinueReadingSeparate', hidden: 'LabelNhContinueReadingHidden' } },
  { id: 'showCustomRecentSeries', group: 'home', text: 'LabelNhExpandedRecentSeries' },
  { id: 'recentSeriesCount', group: 'home', text: 'LabelNhRecentSeriesCount', from: 1, to: 50, whole: true },
  { id: 'showRateFinished', group: 'home', text: 'LabelNhRateFinishedShelf', help: 'LabelNhRateFinishedShelfHelp', server: true },
  { id: 'hideHomeRecentlyAdded', group: 'hide-shelves', text: 'LabelNhHideRecentlyAdded' },
  { id: 'hideHomeRecentSeries', group: 'hide-shelves', text: 'LabelNhHideRecentSeries' },
  { id: 'hideHomeContinueSeries', group: 'hide-shelves', text: 'LabelNhHideContinueSeries' },
  { id: 'hideHomeListenAgain', group: 'hide-shelves', text: 'LabelNhHideListenAgain' },
  { id: 'hideHomeDiscover', group: 'hide-shelves', text: 'LabelNhHideDiscover' },
  { id: 'hideHomeNewAuthors', group: 'hide-shelves', text: 'LabelNhHideNewAuthors' },
  { id: 'autoplaySeries', group: 'listening', text: 'LabelNhAutoplaySeries', help: 'LabelNhAutoplaySeriesHelp' },
  { id: 'crossLibrarySearch', group: 'listening', text: 'LabelNhCrossLibrarySearch', help: 'LabelNhCrossLibrarySearchHelp', lock: 'lockGlobalSearch' },
  { id: 'showFinishedBookTools', group: 'listening', text: 'LabelNhFinishedBookTools' },
  { id: 'showRatings', group: 'ratings', text: 'LabelNhEnableRatings', lock: 'lockRatings', server: true },
  { id: 'showCardRatings', group: 'ratings', text: 'LabelNhCardRatings', lock: 'lockCardRatings', server: true },
  { id: 'starStep', group: 'ratings', text: 'LabelNhRatingPrecision', choices: { 1: 'LabelNhStarsFull', 0.5: 'LabelNhStarsHalf', 0.25: 'LabelNhStarsQuarter' }, number: true, server: true },
  { id: 'hideRailSeries', group: 'hide-tabs', text: 'LabelNhHideRailSeries' },
  { id: 'hideRailCollections', group: 'hide-tabs', text: 'LabelNhHideRailCollections' },
  { id: 'hideRailAuthors', group: 'hide-tabs', text: 'LabelNhHideRailAuthors' },
  { id: 'hideRailNarrators', group: 'hide-tabs', text: 'LabelNhHideRailNarrators' },
  { id: 'hideRailStats', group: 'hide-tabs', text: 'LabelNhHideRailStats' }
]
const SHELF_NAMES = { 'continue-listening': 'LabelNhShelfContinueListening', 'recently-added': 'LabelNhShelfRecentlyAdded', 'recent-series': 'LabelNhShelfRecentSeries', 'continue-series': 'LabelNhShelfContinueSeries', 'listen-again': 'LabelNhShelfListenAgain', discover: 'LabelNhShelfDiscover', 'new-authors': 'LabelNhShelfNewestAuthors' }
const LOCKS = { lockRatings: 'LabelNhLockRatings', lockCardRatings: 'LabelNhLockCardRatings', lockGlobalSearch: 'LabelNhCrossLibrarySearch', lockHeroCarousel: 'LabelNhHomeCarousel' }

// What never goes to everyone from this phone: what is only yours, what is only this app's, and how this phone looks
const ONLY_HERE = ['themeVersion', 'nhGlassEffect', 'nhGlassEffectSlots', 'active', 'drawerFontScale', 'localAvatarDataUrl', 'useServerLogo', 'familyStats', 'nhServerMode', 'interface', 'lastInterface']

const LOGO_TYPES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' }
const BIGGEST = 2 * 1024 * 1024
// A number is saved once you stop typing: "12" on the way to "1.2" must not count
const TYPING = 600

const settings = () => app.store.state.nhSettings
const serverOn = () => app.store.getters.nhServerFeaturesOn
const admin = () => app.store.getters['user/getIsAdminOrUp']
const locked = (key) => !!app.store.state.nhServerLocks[key]
const order = () => (settings().homeOrder?.length ? settings().homeOrder : SHELVES)
const libraries = () => app.store.state.libraries.libraries || []
const byId = (id) => SETTINGS.find((setting) => setting.id === id)

export async function save(key, value) {
  app.store.commit('setNhSetting', { key, value })
  await app.store.dispatch('saveNhSettings')
}
// What the server has right now. A save writes the whole file, so anything missing here (locks, other
// values) gets erased there: a failed read has to stop the save. Only a 404 means nothing was saved yet.
async function readServerConfig() {
  const config = await app.server.get('/_nh/server-config.json').catch((error) => {
    if (error?.status === 404) return {}
    throw error
  })
  if (config && typeof config !== 'object') throw new Error('Unexpected answer')
  return { ...config }
}
async function saveOnServer(config) {
  // The same as NanoHive's own page does it: no page code in any of the texts
  const clean = Object.fromEntries(Object.entries(config).map(([key, value]) => [key, typeof value === 'string' ? value.replace(/[<>]/g, '') : value]))
  await app.server.request('PUT', '/_nh/data/server-config.json', clean)
  app.store.commit('setNhServerConfig', config)
}

export default {
  // It has a screen of its own, and that one was never tied to NanoHive's look
  always: true,
  data: () => ({ savingLogo: false, savingDefaults: false, defaults: '' }),
  methods: {
    set(id, value) {
      const { choices, number, from, to, whole } = byId(id)
      if (from !== undefined) return this.setNumber(id, value, from, to, whole)
      if (choices) return save(id, number ? Number(value) : value)
      return save(id, value === 'no' || value === 'false' ? false : !!value)
    },
    setNumber(id, typed, from, to, whole) {
      const number = Number(typed)
      if (typed === '' || !Number.isFinite(number)) return
      const kept = Math.min(to, Math.max(from, number))
      this.timers = this.timers || {}
      clearTimeout(this.timers[id])
      this.timers[id] = setTimeout(() => save(id, whole ? Math.round(kept) : kept), TYPING)
    },
    move(shelf, by) {
      const list = [...order()]
      const at = list.indexOf(shelf)
      if (!list[at + by]) return
      ;[list[at], list[at + by]] = [list[at + by], list[at]]
      return save('homeOrder', list)
    },

    // An admin's logo goes to the server and becomes everybody's. Anybody else's stays on this phone
    pickLogo() {
      const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' })
      input.onchange = () => input.files[0] && this.useLogo(input.files[0])
      input.click()
    },
    useLogo(file) {
      if (file.size > BIGGEST) return app.say('error', app.text('ToastNhLogoTooBig'))
      const type = LOGO_TYPES[file.type]
      if (!type) return app.say('error', app.text('ToastNhLogoWrongType'))
      const reader = new FileReader()
      reader.onload = () => (admin() && serverOn() ? this.uploadLogo(reader.result.split(',')[1], type) : save('logoUrl', reader.result))
      reader.readAsDataURL(file)
    },
    async uploadLogo(base64, type) {
      this.savingLogo = true
      // By way of a real file, for the same reason as a photo: see upload() in my-photo.js
      const path = `nh-logo-upload-${Date.now()}.tmp`
      try {
        const written = await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache })
        await app.server.request('PUT', `/_nh/data/logo.${type}`, written.uri, { headers: { 'Content-Type': 'application/octet-stream' }, dataType: 'file' })
        await save('logoUrl', `${app.store.getters['user/getServerAddress']}/_nh/logo.${type}`)
      } catch (error) {
        app.say('error', app.text('ToastNhLogoSaveFailed'))
      }
      await Filesystem.deleteFile({ path, directory: Directory.Cache }).catch(() => {})
      this.savingLogo = false
    },

    // For everyone on the server. NH source: nhSrvSave/nhSrvClear and the lock toggles, enhancements.js:1582-1704
    async change(what, done, failed) {
      this.savingDefaults = true
      this.defaults = ''
      this.defaults = await what().then(
        () => done,
        () => failed
      )
      this.savingDefaults = false
    },
    saveDefaults() {
      return this.change(
        async () => {
          const there = await readServerConfig()
          // Your own values, not what an admin's lock makes of them right now
          const mine = { ...settings(), ...app.store.state.nhLockedOriginals }
          ;[...ONLY_HERE, ...app.looksOnly()].forEach((key) => delete mine[key])
          // NanoHive on the web switches the blurred background for every user with this one, so the server keeps its own
          if ('cinematicBg' in there) mine.cinematicBg = there.cinematicBg
          else delete mine.cinematicBg
          await saveOnServer({ ...there, ...mine })
        },
        'saved',
        'not saved'
      )
    },
    clearDefaults() {
      return this.change(() => saveOnServer({}), 'cleared', 'not cleared')
    },
    lock(key, on) {
      // One after the other: each save writes the whole file, so two quick taps would undo each other
      this.saving = (this.saving || Promise.resolve()).then(() => this.saveLock(key, on))
      return this.saving
    },
    async saveLock(key, on) {
      this.defaults = ''
      try {
        const { [key]: gone, ...rest } = await readServerConfig()
        await saveOnServer(on ? { ...rest, [key]: true } : rest)
      } catch (error) {
        this.defaults = 'not saved'
      }
    }
  },
  beforeDestroy() {
    Object.values(this.timers || {}).forEach(clearTimeout)
  },

  facts: {
    settings: () =>
      SETTINGS.filter((setting) => !setting.server || serverOn()).map(({ id, group, text, help, choices, from, to, lock }) => ({
        id,
        group,
        name: app.text(text),
        help: help ? app.text(help) : '',
        kind: choices ? 'choice' : from === undefined ? 'switch' : 'number',
        value: String(settings()[id]),
        on: !choices && from === undefined && !!settings()[id],
        choices: choices ? Object.keys(choices) : [],
        choiceNames: choices ? Object.values(choices).map((key) => app.text(key)) : [],
        from: from ?? null,
        to: to ?? null,
        locked: !!lock && locked(lock)
      })),
    shelves: () => order().map((id, i, all) => ({ id, name: SHELF_NAMES[id] ? app.text(SHELF_NAMES[id]) : id, first: i === 0, last: i === all.length - 1 })),
    ownOrder: () => !!settings().homeOrder?.length,
    libraries: () => (serverOn() ? libraries().map((library) => ({ id: library.id, name: library.name, ratings: ratingsOnFor(settings().ratingLibs, library) })) : []),
    sites: () => SITES.map(({ id, name }) => ({ id, name, logo: logoOf(id), on: chosenSites().includes(id) })),
    ownSites: () => settings().bookSites !== null,
    logo: () => settings().logoUrl || '',
    canPickLogo: () => app.featuresOn(),
    savingLogo: (me) => me.savingLogo,
    server: () => app.store.state.nhBackend || 'unknown',
    serverOn: () => !!serverOn(),
    forEveryone: () => admin() && app.featuresOn() && !!serverOn(),
    savingDefaults: (me) => me.savingDefaults,
    defaults: (me) => me.defaults,
    locks: () => (admin() && app.featuresOn() && serverOn() ? Object.keys(LOCKS).map((id) => ({ id, name: app.text(LOCKS[id]), on: locked(id) })) : []),
    startAt: (me) => (me.$route.query.section === 'server' ? 'server' : null)
  },
  act: (me) => ({
    toggle: (id) => me.set(id, !settings()[id]),
    set: (id, value) => me.set(id, value),
    shelfUp: (id) => me.move(id, -1),
    shelfDown: (id) => me.move(id, 1),
    resetOrder: () => save('homeOrder', []),
    toggleRatings(library) {
      const { ratingLibs } = settings()
      const on = ratingsOnFor(ratingLibs, libraries().find(({ id }) => id === library))
      return save('ratingLibs', { ...(ratingLibs && typeof ratingLibs === 'object' && ratingLibs), [library]: !on })
    },
    toggleSite: (id) => save('bookSites', chosenSites().includes(id) ? chosenSites().filter((site) => site !== id) : [...chosenSites(), id]),
    resetSites: () => save('bookSites', null),
    setLogo: (address) => save('logoUrl', address),
    pickLogo: () => me.pickLogo(),
    saveDefaults: () => me.saveDefaults(),
    clearDefaults: () => me.clearDefaults(),
    toggleLock: (id) => me.lock(id, !locked(id))
  })
}
