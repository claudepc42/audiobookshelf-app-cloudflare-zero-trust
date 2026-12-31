import Vue from 'vue'
import { closesWithBack } from '@/interface/kit'

/* The windows that are open right now, the newest one last. While there is one, B closes it, and up and down move what is in it,
   as you would expect from the buttons of a console. */
export const windows = Vue.observable({ open: [] })

/* For a component with `isOpen` and `shut`. With `own` it is a window the app knows nothing about, so the phone's back button has to
   be told about it */
export const isWindow = {
  watch: {
    isOpen: {
      immediate: true,
      handler(open) {
        windows.open = windows.open.filter((one) => one.id !== this._uid)
        if (open) windows.open.push({ id: this._uid, shut: () => this.shut() })
        if (!this.own) return
        this.back = this.back || closesWithBack(() => this.shut())
        this.back(open)
      }
    }
  },
  beforeDestroy() {
    windows.open = windows.open.filter((one) => one.id !== this._uid)
    this.back?.(false)
  }
}
