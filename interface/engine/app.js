import Vue from 'vue'

// The one place where the engine reaches the rest of the app. Themes never import this.
let nuxt = null
let ready = null
let featuresOn = null
let looksOnly = () => []
// looks: the names of settings that only count for the look of one theme, see themes.js
export const connect = (app, on, looks = looksOnly) => {
  nuxt = app
  featuresOn = on
  looksOnly = looks
  // Nuxt only announces this once, and only to those who asked before
  ready = new Promise((done) => window.onNuxtReady(done))
}
export const app = {
  get store() {
    return nuxt.store
  },
  get router() {
    return nuxt.router
  },
  // Whether NanoHive's features are on: always, except in the plain official look
  featuresOn: () => featuresOn(),
  looksOnly: () => looksOnly(),
  get root() {
    return window.$nuxt?.$root
  },
  // The app's own way to talk to the server (sign-in, Cloudflare, saved copies)
  get server() {
    return nuxt.$nativeHttp
  },
  get bus() {
    return nuxt.$eventBus
  },
  // What is stored on the phone: downloads and settings
  get db() {
    return nuxt.$db
  },
  get saved() {
    return nuxt.$localStore
  },
  // Resolves as soon as the first screen is there
  get ready() {
    return ready
  },
  // Saved copies of covers
  get covers() {
    return nuxt.$coverCache
  },
  // The language you picked, such as en-us
  get language() {
    return Vue.prototype.$languageCodes?.current || 'en'
  },
  get version() {
    return window.$nuxt.$config.cfztVersion
  },
  // Says once per server that this needs a NanoHive server, with a button to the setting that hides these features
  needsServer: () => nuxt.$nhNeedsServer(),
  text: (key, subs) => Vue.prototype.$getString(key, subs),
  say: (kind, text) => Vue.prototype.$toast[kind](text)
}
