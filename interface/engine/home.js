import Vue from 'vue'
import { app } from './app'

/* The shelves of Home. The official Home page does the work (loading, saved copies, what to show without a connection),
   the engine only reads along. When a theme puts one of these features on another screen, the same page logic runs
   without being drawn, so the feature works there too. */
const live = Vue.observable({ page: null })
let readers = 0
let hidden = null

export const home = {
  get shelves() {
    return live.page?.shelves || []
  },
  get loading() {
    return !!live.page?.isLoading
  },
  // Takes a book off both "continue" shelves, after the server has done the same
  drop(id) {
    if (!live.page) return
    live.page.shelves = live.page.shelves.map((shelf) => {
      if (shelf.id !== 'continue-listening' && shelf.id !== 'continue-reading') return shelf
      return { ...shelf, entities: shelf.entities.filter((e) => e.id !== id) }
    })
  },

  // The Home page opens and closes
  attach(page) {
    if (hidden && page !== hidden) stopHidden()
    live.page = page
  },
  detach(page) {
    if (live.page !== page) return
    live.page = null
    if (readers) startHidden()
  },

  // A feature that needs the shelves appears on a screen and goes away again
  read() {
    if (++readers && !live.page) startHidden()
  },
  release() {
    if (--readers <= 0 && hidden) stopHidden()
  }
}

async function startHidden() {
  const { default: HomePage } = await import('@/pages/bookshelf/index.vue')
  if (!readers || live.page) return
  hidden = new Vue({ extends: HomePage, parent: app.root, render: (h) => h() })
  home.attach(hidden)
  hidden.$mount()
}

function stopHidden() {
  const page = hidden
  hidden = null
  if (live.page === page) live.page = null
  page.$destroy()
}
