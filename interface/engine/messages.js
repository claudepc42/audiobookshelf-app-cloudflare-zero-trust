import Vue from 'vue'

/* Short messages: something worked, or it didn't. The app shows them with a library of its own. A theme can draw them instead:
   with a piece for "messages" they are kept here for as long as they are to be seen. */
const shown = Vue.observable({ messages: [] })
const SECONDS = 5
let count = 0

const drop = (id) => (shown.messages = shown.messages.filter((message) => message.id !== id))
function add(kind, content, { timeout = SECONDS * 1000 } = {}) {
  const id = ++count
  // One with a button is a component for the library. `said` is the same in words
  const { text, button } = content?.said || { text: String(content) }
  shown.messages = [...shown.messages, { id, kind, text, button: button || '', press: content?.listeners?.open }]
  if (timeout) setTimeout(() => drop(id), timeout)
  return id
}

// Stands in for the library's $toast, and hands on to it unless `drawn` says that the theme in charge has a piece
export function catchMessages(drawn) {
  const library = Vue.prototype.$toast
  const through = (kind) => (content, options) => (drawn() ? add(kind || 'info', content, options) : (kind ? library[kind] : library)(content, options))
  Vue.prototype.$toast = Object.assign(through(), library, ...['info', 'success', 'error', 'warning'].map((kind) => ({ [kind]: through(kind) })))
}

export default {
  facts: { messages: () => shown.messages.map(({ id, kind, text, button }) => ({ id, kind, text, button })) },
  act: () => ({
    dismiss: drop,
    press(id) {
      shown.messages.find((message) => message.id === id)?.press?.()
      drop(id)
    }
  })
}
