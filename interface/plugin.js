import Vue from 'vue'
import { app as inside, connect } from './engine/app'
import { watchLastServer } from './engine/last-server'
import { catchMessages } from './engine/messages'
import { watchServer } from './engine/nanohive-server'
import { watchQuestions } from './engine/question'
import { activeId, chainOf, couldNotStart, customOn, draws, featuresOn, frame, hasOwnColors, look, lookChanges, looksOnly, openWith, optionsOf, pieceFor, prepare, startThemes, state, switchCustom, themeList, themes, use, widgetColors } from './loader/themes'
import { defaultTheme } from './loader/default-theme'
import { calls } from './loader/draw'
import { edges, forgetFirstColor } from './loader/edges'
import { guard } from './loader/guard'
import { living } from './loader/living'
import { openThemeList, watchThreeFingers } from './loader/theme-list'
import InterfaceRow from './loader/InterfaceRow.vue'
import './loader/frame.css'
import ThemePart from './loader/ThemePart'

// Starts the theme framework, before the first screen is drawn
export default async ({ app, store }) => {
  connect(app, featuresOn, looksOnly)
  openWith(defaultTheme)
  Vue.component('theme-part', ThemePart)
  Vue.component('interface-row', InterfaceRow)
  // Not through Nuxt: cards are made without a parent and would not find it. The second row is for the checks
  Vue.prototype.$interface = {
    ...{ activeId, customOn, draws, featuresOn, hasOwnColors, look, openThemeList, switchCustom, themeList, use, widgetColors },
    ...{ calls, chainOf, edges, living, optionsOf, pieceFor, prepare, state, themes }
  }
  watchThreeFingers()
  watchQuestions(() => !!pieceFor('question'))
  catchMessages(() => !!pieceFor('messages'))
  watchLastServer()

  // Your settings: colors, features, NanoHive's own switch. Not waited for, they fill in as the first screen appears
  const settings = store.dispatch('loadNhSettings')
  startThemes(settings)
  // Only then is it clear whether NanoHive's features are on, and with them whether to ask its server at all
  settings.catch(() => {}).then(watchServer)

  // The interface you picked, for the user who is signed in on this phone
  const chosen = (await app.$localStore.getNhSettings())?.interface
  if (themes[chosen]) {
    if (guard.mayStart(chosen)) {
      await prepare(chosen)
      inside.ready.then(() => setTimeout(guard.started, 3000))
    } else couldNotStart(chosen)
  }
  // Someone else signs in, with another interface
  store.watch(
    ({ nhSettings }) => nhSettings.interface,
    (id) => themes[id] && !state.ready[id] && prepare(id)
  )

  // NanoHive's colors only for what builds on it, even if something else was saved, such as before a theme changed its base
  store.watch(
    ({ nhSettings, nhThemeActive }) => activeId() === nhSettings.interface && hasOwnColors() !== nhThemeActive,
    (differs) => differs && store.dispatch('setNhThemeEnabled', hasOwnColors()),
    { immediate: true }
  )

  // The theme in charge and what it builds on, for the styles: html[data-interface~='nanohive']
  store.watch(
    () => chainOf(activeId()).join(' '),
    (chain) => {
      lookChanges()
      document.documentElement.dataset.interface = chain
    },
    { immediate: true }
  )
  store.watch(frame, (now) => (document.documentElement.dataset.frame = now), { immediate: true })
  forgetFirstColor()
}
