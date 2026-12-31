import Vue from 'vue'

/* The windows that are open right now, the newest one last. While there is one, B closes it, and up and down move what is in it,
   as you would expect from the buttons of a console. */
export const windows = Vue.observable({ open: [] })

// For a component with `isOpen` and `shut`
export const isWindow = {
  watch: {
    isOpen: {
      immediate: true,
      handler(open) {
        windows.open = windows.open.filter((one) => one.id !== this._uid)
        if (open) windows.open.push({ id: this._uid, shut: () => this.shut() })
      }
    }
  },
  beforeDestroy() {
    windows.open = windows.open.filter((one) => one.id !== this._uid)
  }
}
