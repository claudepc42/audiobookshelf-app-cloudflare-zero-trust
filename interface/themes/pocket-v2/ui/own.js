import Vue from 'vue'
import { memory } from '@/interface/kit'

/* What this theme remembers of its own, on this phone and for all books. Each can be changed in two places: where you need it, and
   among the settings.
     picture     what is on top of the big player, see Views.vue
     realBooks   whether the pages of e-books have their own colors instead of the four greens */
const KEYS = { picture: 'pocket-picture', realBooks: 'pocket-book-colors' }

export const own = Vue.observable({ picture: 'cover', realBooks: false })

memory.get(KEYS.picture).then((picture) => (own.picture = picture || own.picture))
memory.get(KEYS.realBooks).then((colors) => (own.realBooks = colors === 'real'))

export function showOnTop(picture) {
  own.picture = picture
  memory.set(KEYS.picture, picture)
}
export function flipBooks() {
  own.realBooks = !own.realBooks
  memory.set(KEYS.realBooks, own.realBooks ? 'real' : 'green')
}
