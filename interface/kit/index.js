import { Dialog } from '@capacitor/dialog'
import { Preferences } from '@capacitor/preferences'
import { retryImageLoad, rememberCover } from '@/plugins/imageRetry'
import { getAverageColorFromCoverUrl } from '@/utils/coverAverageColor'
import { app } from '../engine/app'
import { whileOpen } from '../loader/layer'
import { use } from '../loader/themes'

/* What a theme may use besides `facts`, `act` and `options`.

   Available everywhere, without importing:
     <theme-part name="…">        puts another part inside a piece
     <modals-modal v-model="…">   the app's pop-up frame, <ui-library-icon icon="…"> a library's icon
     v-saved-cover="cover"        shows a cover, or its saved copy when there is no signal. Sizes: v-saved-cover:mid and
                                  :full. As a background: v-saved-cover.bg
     $strings, $getString(name)   the app's own words, in the language you picked
     data-entry="id"              on each entry of a long list: the place in it stays when another theme takes over */

// For a cover: <img v-saved-cover="cover" @load="coverLoaded" @error="coverFailed">. Keeps a copy, and tries again later
export const coverLoaded = (e) => rememberCover(e.target)
export const coverFailed = (e) => retryImageLoad(e.target)
// The same without an <img>: calls show(address) with the best copy there is, now and when a better one arrives. Gives back
// a function that stops it
export const followCover = (cover, show, size) => app.covers.use(cover, show, size)

// Its average color, { rgba, isLight }, or null when it can't be read
export const averageColor = (cover) => getAverageColorFromCoverUrl({ $coverCache: app.covers, $nativeHttp: app.server }, cover)

// A short message at the bottom. kind: info, success, error or warning
export const say = (kind, text) => app.say(kind, text)

/* Asks something, in the same window as the app's own questions, and gives back yes or no. For what a theme wants to be sure about
   before it calls an action that doesn't ask by itself. { title, text, yes, no }: what the two buttons say, when it isn't OK and Cancel */
export async function ask({ title, text = '', yes, no }) {
  const { value } = await Dialog.confirm({ title, message: text, ...(yes && { okButtonTitle: yes }), ...(no && { cancelButtonTitle: no }) })
  return value
}

// Saves settings of the theme's own, those it lists under "options" in its theme.json
export async function changeOptions(changes) {
  Object.entries(changes).forEach(([key, value]) => app.store.commit('setNhSetting', { key, value }))
  await app.store.dispatch('saveNhSettings')
}

// Something small a theme remembers on this phone, as text
export const memory = {
  get: async (key) => (await Preferences.get({ key }))?.value || null,
  set: (key, value) => Preferences.set({ key, value })
}

// For a window of the theme's own, one that no fact knows about: call what this gives back with yes or no whenever it opens or closes.
// While it is open, the back button closes it, by calling `close`, and does nothing else
export const closesWithBack = (close) => whileOpen(close)

export const pickInterface = (id) => use(id)
export const appVersion = () => app.version
