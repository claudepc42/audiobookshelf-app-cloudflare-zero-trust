import Vue from 'vue'
import { app } from '../engine/app'

/* Smaller parts of an official screen, on a screen of a theme's own. The logic of their screen then runs without being drawn,
   once for each thing it is about, for as long as one of its parts is shown somewhere. */
const BOOK = ['book-cover', 'book-title', 'book-warning', 'book-actions', 'book-progress', 'book-facts', 'book-text', 'book-episodes', 'book-chapters', 'book-tracks', 'book-ebooks']
const SCREENS = [
  { parts: ['shelves'], load: () => import('../borrowed/pages/bookshelf/index.vue'), about: () => ({}) },
  { parts: BOOK, load: () => import('../borrowed/pages/item/_id/index.vue'), about: ({ book }) => book && { libraryItem: null, libraryItemId: book } }
]
export const belongsToScreen = (name) => SCREENS.some(({ parts }) => parts.includes(name))

const running = new Map()

// Gives back { screen, end }. `screen.vm` is there as soon as it has been loaded
export function unseen(name, of) {
  const { parts, load, about } = SCREENS.find((one) => one.parts.includes(name))
  const data = about(of)
  if (!data) return { screen: { vm: null }, end: () => {} }
  const key = `${parts[0]} ${JSON.stringify(of)}`
  if (!running.has(key)) {
    const screen = Vue.observable({ vm: null })
    running.set(key, { screen, places: 0 })
    load().then(({ default: Screen }) => {
      if (!running.has(key)) return
      const vm = new Vue({ extends: Screen, parent: app.root, data: () => data, render: (h) => h() })
      screen.vm = vm
      vm.$mount()
    })
  }
  const one = running.get(key)
  one.places++
  return {
    screen: one.screen,
    end() {
      if (--one.places) return
      running.delete(key)
      one.screen.vm?.$destroy()
    }
  }
}
