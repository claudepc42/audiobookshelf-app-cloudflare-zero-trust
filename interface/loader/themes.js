import Vue from 'vue'
import { app } from '../engine/app'
import { features } from '../engine'
import { parts, VERSION } from '../parts'
import box from '../parts/box'
import { paintEdges, watchEdges } from './edges'
import { guard } from './guard'

/* Finds the themes, loads their pieces, and says which piece draws which part.

   A theme is a folder in interface/themes with a theme.json in it. Nothing else has to know about it.
     theme.json          what it is called and what it builds on:
                           name, partsList   its name, and the version of the parts list it was made for
                           base              the theme that draws what this one doesn't: nanohive, official or any other
                           borrow            { "<part>": "<theme>" }  single pieces of other themes
                           official          [ parts the app should draw itself, whatever the base has ]
                           elsewhere         [ parts that are not drawn at their usual place, because a piece of this theme puts them
                                             somewhere else with <theme-part name="…"> ]
                           options           [ names of settings the theme shows and uses for its look ]
                           look              how the official screens should look, see lookOf() below
     pieces/<part>.vue   draws one part
     theme.css           optional, for everything around the pieces, and for styles they share. It only counts while this theme
                         is on, or one that builds on it, and in single pieces of it that others borrow, see styles.js
     setup.js            optional, for what isn't tied to a piece, such as turning options into colors. Runs once
   With "boxes": true, every part it has no piece for yet is a plain box with all facts and buttons, until you draw it.

   Who draws a part: the chosen theme, then the theme it builds on, and so on. If none of them has a piece, a NanoHive
   feature is drawn by NanoHive's piece and an official part by the official app. */

export const OFFICIAL = 'official'
export const DEFAULT = 'nanohive'

const metas = require.context('@/interface/themes', true, /^\.\/[\w-]+\/theme\.json$/)
const pieceFiles = require.context('@/interface/themes', true, /^\.\/[\w-]+\/pieces\/.+\.vue$/, 'lazy')
const styleFiles = require.context('@/interface/themes', true, /^\.\/[\w-]+\/theme\.css$/, 'lazy')
const setupFiles = require.context('@/interface/themes', true, /^\.\/[\w-]+\/setup\.js$/, 'lazy')

export const themes = { [OFFICIAL]: { id: OFFICIAL, name: 'Audiobookshelf', base: null, options: [], borrow: {}, files: {} } }
metas.keys().forEach((key) => {
  const id = key.split('/')[1]
  const about = metas(key)
  themes[id] = { base: OFFICIAL, options: [], borrow: {}, ...about, id, files: {} }
  if (about.partsList > VERSION) console.warn(`[interface] theme "${id}" was made for parts list ${about.partsList}, this app has ${VERSION}`)
})
pieceFiles.keys().forEach((key) => {
  const [, id, , ...rest] = key.split('/')
  if (themes[id]) themes[id].files[rest.join('/').replace('.vue', '')] = () => pieceFiles(key).then((m) => m.default)
})

// What can't be loaded is reported and left out. The next theme in line draws that part, the rest of this one works
const unloadable = (id, name, error) => console.error(`[interface] "${name}" of theme "${id}" could not be loaded: ${error?.message || error}`)

// theme -> part -> { from: the theme the piece belongs to, component }
const pieces = { [OFFICIAL]: {}, [DEFAULT]: {} }
// The default theme is there from the first moment, see default-theme.js
let defaultSetup = null
export function openWith({ files, setup }) {
  defaultSetup = setup
  files.keys().forEach((key) => {
    const name = key.replace(/^\.\/|\.vue$/g, '')
    try {
      pieces[DEFAULT][name] = { from: DEFAULT, component: files(key).default }
    } catch (error) {
      unloadable(DEFAULT, name, error)
    }
  })
}

// ready: themes whose pieces are loaded. failed: pieces that crashed. blocked: a theme that could not start
export const state = Vue.observable({ ready: { [OFFICIAL]: true, [DEFAULT]: true }, failed: {}, blocked: null })

// The theme itself and everything it builds on
export function chainOf(id) {
  const chain = []
  for (let theme = themes[id]; theme && !chain.includes(theme.id); theme = themes[theme.base]) chain.push(theme.id)
  return chain.includes(OFFICIAL) ? chain : [...chain, OFFICIAL]
}

/* The theme in charge. Saved with NanoHive's settings: `active` is NanoHive's own switch, as before, and `interface` is only
   there for any other theme. An older version of the app ignores it. */
export function activeId() {
  const { nhSettings, nhThemeActive } = app.store.state
  const chosen = nhSettings.interface
  if (chosen && themes[chosen] && state.ready[chosen] && state.blocked !== chosen) return chosen
  return nhThemeActive ? DEFAULT : OFFICIAL
}

/* How a theme wants the official screens it doesn't draw itself, from "look" in its theme.json:
     plainShelves   covers without the wooden shelves, whatever the setting says
     twoColumns     series and collections two side by side
     ownColors      it brings its own colors. The one you picked in the app's settings counts for the other themes
     floatingPlayer the pages run on behind the small player, so their end needs room to come out from under it
     widget         its colors for the home screen widget, all five as #rrggbb: background, title, text, buttons, track. Android only.
                    Without them the widget has NanoHive's */
const lookOf = (id, key) => chainOf(id).map((one) => themes[one].look?.[key]).find((value) => value !== undefined)
export const look = (key) => lookOf(activeId(), key)
export const hasOwnColors = (id = activeId()) => !!lookOf(id, 'ownColors')
export const widgetColors = (id) => lookOf(id, 'widget')

// What has to be noted while the old theme is still there, such as where you are in a list. Called just before it goes
export const beforeLook = new Set()
// now: one theme is taking over from another at this very moment, until everything has been drawn
export const change = { now: false }
export function lookChanges() {
  beforeLook.forEach((note) => note())
  change.now = true
  Vue.nextTick(() => (change.now = false))
}

// How the frame is laid out, see frame.css
export const frame = () => (activeId() === OFFICIAL || activeId() === DEFAULT ? (look('floatingPlayer') ? 'floating' : '') : pieceFor('player-mini') ? 'flow' : 'flow app-player')

// NanoHive's features belong to every theme. Only the plain official look goes without, as it always did
export const featuresOn = () => activeId() !== OFFICIAL

// The switch next to "Custom themes" in every menu: off is the official look, on brings back the theme you had last
export const customOn = () => activeId() !== OFFICIAL
export function switchCustom() {
  const last = app.store.state.nhSettings.lastInterface
  return use(customOn() ? OFFICIAL : themes[last] ? last : DEFAULT)
}

// Whether a theme draws this part here, for official screens that make room for it. One of NanoHive's features also has to be wanted
export function draws(name, of) {
  const feature = features[name]
  if (!feature) return !!pieceFor(name)
  return (feature.always || featuresOn()) && (!feature.wanted || !!feature.wanted(of))
}

// With "boxes" in its theme.json, a theme has a plain box for everything it doesn't draw yet
const boxFor = (id, name) => themes[id].boxes && parts[name] && !parts[name].optional && { from: id, component: box(name) }

// NanoHive's are there from the start. A theme that others borrow from has some for its pieces, too
const loadStyles = (id) => id !== DEFAULT && styleFiles.keys().includes(`./${id}/theme.css`) && styleFiles(`./${id}/theme.css`).catch((error) => unloadable(id, 'theme.css', error))

async function load(id) {
  if (pieces[id]) return
  const { files, borrow } = themes[id]
  const own = {}
  const piece = async (from, name) => {
    try {
      const component = themes[from].files[name] ? await themes[from].files[name]() : boxFor(from, name)?.component
      if (!component) throw new Error('there is nothing in it')
      own[name] = { from, component }
    } catch (error) {
      unloadable(from, name, error)
    }
  }
  await Promise.all([
    ...Object.keys(files).map((name) => piece(id, name)),
    ...Object.keys(borrow)
      .filter((name) => !files[name])
      .map((name) => piece(borrow[name], name)),
    ...[id, ...Object.values(borrow)].map(loadStyles),
    setupFiles.keys().includes(`./${id}/setup.js`) &&
      setupFiles(`./${id}/setup.js`)
        .then((m) => setUp(id, m.default))
        .catch((error) => unloadable(id, 'setup.js', error))
  ])
  pieces[id] = own
}

// Loads a theme and what it builds on, so that switching to it never shows a half-drawn screen
export async function prepare(id) {
  await Promise.all(chainOf(id).map(load))
  Vue.set(state.ready, id, true)
}

// For a theme the app got stuck with, see guard.js: NanoHive takes over, and the app says so
export function couldNotStart(id) {
  state.blocked = id
  app.ready.then(() => app.say('error', `${themes[id].name} could not start, so this is ${themes[activeId()].name}.`))
}

// Switches on the spot and remembers it. Picked by hand, so whatever went wrong with it before is forgotten
export async function use(id) {
  await prepare(id)
  const { store } = app
  const before = activeId()
  guard.started()
  state.failed = {}
  state.blocked = null
  const other = id !== OFFICIAL && id !== DEFAULT
  // For the way back from the official look, see switchCustom(). Without it that is NanoHive
  if (id === OFFICIAL && before !== OFFICIAL && (before !== DEFAULT || store.state.nhSettings.lastInterface)) store.commit('setNhSetting', { key: 'lastInterface', value: before === DEFAULT ? null : before })
  if (other || store.state.nhSettings.interface) store.commit('setNhSetting', { key: 'interface', value: other ? id : null })
  await store.dispatch('setNhThemeEnabled', hasOwnColors(id))
  await store.dispatch('saveNhSettings')
}

// The same object every time, so nobody takes a piece for a new one
const found = new Map()
const pieceOf = (id, name) => {
  const piece = pieces[id]?.[name] || boxFor(id, name)
  if (!piece || state.failed[`${id}:${name}`]) return null
  if (found.get(`${id}:${name}`)?.component !== piece.component) found.set(`${id}:${name}`, { id, ...piece })
  return found.get(`${id}:${name}`)
}

const lastResorts = {}
const lastResort = (name) => (lastResorts[name] = lastResorts[name] || { id: 'box', from: 'box', component: box(name) })

// The piece that draws a part, or null when the official app draws it
export function pieceFor(name) {
  const chain = chainOf(activeId())
  for (const id of chain) {
    if (themes[id].official?.includes(name)) break
    const piece = pieceOf(id, name)
    if (piece) return piece
  }
  const { fallback } = parts[name] || {}
  if (!fallback) return null
  // If even the default's piece crashed, a plain box is better than a hole
  return (!chain.includes(fallback) && pieceOf(fallback, name)) || lastResort(name)
}

// Whether the theme puts a part somewhere else than where the app has it
export const isElsewhere = (name) => chainOf(activeId()).some((id) => themes[id].elsewhere?.includes(name))

export function pieceFailed(piece, name, error, where) {
  console.error(`[interface] "${name}" of theme "${piece.id}" went wrong (${where}): ${error?.message || error}`)
  // A button that goes wrong is reported, but the piece itself is still fine. One that is out already changes nothing any more,
  // or everything would be drawn again without end
  const key = `${piece.id}:${name}`
  if (!/handler/.test(where) && !state.failed[key]) state.failed = { ...state.failed, [key]: true }
}

// The settings a theme asked for in its theme.json, always as they are right now
const options = {}
export function optionsOf(id) {
  if (!options[id]) {
    options[id] = {}
    ;(themes[id]?.options || []).forEach((key) => Object.defineProperty(options[id], key, { enumerable: true, get: () => app.store.state.nhSettings[key] }))
  }
  return options[id]
}

/* What setup.js of a theme gets:
     options          its options
     watchOptions     calls a function now, whenever one of them changes, and when the theme comes on. While it is off, nothing
                      is called: another theme may use the same names for its colors. Only NanoHive always goes first
     isOn, watch      whether this theme is on, or one that builds on it; calls a function now and when something changes
     themesOff        whether all custom themes are switched off, so that the app has its own look
     edges            (top, bottom, dark) => the colors of the strips behind the phone's own bars while this theme is on, as #rrggbb,
                      and whether the clock on top has to be dark to be seen
     settingsLoaded   when what you have saved is there, and can be saved over */
let settingsLoaded = null
// Right after the start the files of the theme you picked are still being loaded. Until then another one only stands in for it
function onItsWay() {
  const { interface: chosen } = app.store.state.nhSettings
  return !!themes[chosen] && !state.ready[chosen] && state.blocked !== chosen
}
function setUp(id, setup) {
  const { store } = app
  const watch = (get, react) => store.watch(get, react, { immediate: true })
  const isOn = () => !onItsWay() && chainOf(activeId()).includes(id)
  const themesOff = () => !onItsWay() && activeId() === OFFICIAL
  setup({
    options: optionsOf(id),
    watchOptions: (react) => watch(() => [activeId(), ...Object.values(optionsOf(id))], () => (id === DEFAULT || isOn()) && react()),
    isOn,
    themesOff,
    watch,
    edges: (top, bottom, dark) => paintEdges(id, top, bottom, dark),
    settingsLoaded
  })
}
export function startThemes(loaded) {
  settingsLoaded = loaded
  setUp(DEFAULT, defaultSetup)
  watchEdges(() => chainOf(activeId()))
}

/* Settings of a theme's own look stay on this phone when an admin makes theirs the start for everyone. NanoHive's go along: its own
   server knows them, and so does NanoHive on the web */
export const looksOnly = () => Object.values(themes).flatMap(({ options: own }) => own).filter((key) => !themes[DEFAULT].options.includes(key))

// NanoHive, the official look, then the rest by name
export const themeList = () => {
  const rest = Object.values(themes).filter(({ id }) => id !== OFFICIAL && id !== DEFAULT)
  return [themes[DEFAULT], themes[OFFICIAL], ...rest.sort((a, b) => a.name.localeCompare(b.name))].map(({ id, name }) => ({ id, name }))
}
