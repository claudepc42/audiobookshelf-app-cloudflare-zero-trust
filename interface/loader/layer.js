import Vue from 'vue'
import { app } from '../engine/app'
import { change } from './themes'

/* What every pop-up needs, whoever draws it: it lies over the whole screen, the back button closes it, and the page behind it
   holds still. A piece decides for itself how it comes and goes, so it is always there and shows nothing while facts.open is no. */

// How to close those that are open right now, the newest one last. The back button only closes that one
const open = []
const closeNewest = () => open[open.length - 1]?.()

// Call what this gives back with yes or no, whenever the pop-up opens or closes
export function whileOpen(close) {
  const one = () => close()
  return (now) => {
    const at = open.indexOf(one)
    if (!!now === at >= 0) return
    if (now) open.push(one)
    else open.splice(at, 1)
    const any = open.length > 0
    app.store.commit('globals/setIsModalOpen', any)
    document.documentElement.classList.toggle('modal-open', any)
    app.bus.$off('close-modal', closeNewest)
    if (any) app.bus.$on('close-modal', closeNewest)
  }
}

const appear = (vm) => (vm.setShow ? vm.setShow() : vm.$children.forEach(appear))

// A borrowed pop-up, drawn on top of the page. Every official one has `show` to open and close it
export function openLayer(host) {
  const layer = new Vue({ parent: host, render: (h) => (host.piece ? host.drawPart(h) : h()) }).$mount()
  document.body.appendChild(layer.$el)

  const turn = whileOpen(host.closeLayer)
  host.$watch(() => host.piece && host.show, turn, { immediate: true })

  // The official pop-up only appears at the moment it is opened. When its drawing returns in between, its frame has to be told.
  // Closing and opening it again would do as well, but it would forget what you have typed
  const back = () => host.$nextTick(() => appear(host))
  host.$watch('piece', (now, before) => {
    if (!now && before && host.show) back()
  })
  // The same for one that is new because the screen around it has been drawn anew
  if (change.now && !host.piece && host.show) back()
  return {
    redraw: () => layer.$forceUpdate(),
    close() {
      turn(false)
      // An official one that is open has moved to the end of the page. There it would stay and take every tap
      if (change.now) host.el?.remove?.()
      layer.$el.remove()
      layer.$destroy()
    }
  }
}
