import Vue from 'vue'
import { AbsLogger } from '@/plugins/capacitor'
import { app } from './app'

/* The NanoHive server behind Audiobookshelf: whether it is there, and what its admin has set. Ratings, reports, art and the
   shared statistics need it. The answers are kept in the store (nhBackend, nhServerConfig, nhServerLocks). */
let asking = false
let askedFor = -1
let checkedAt = 0

// Until it is known whether it is there it counts as there, so that a slow start never hides anything. But nobody asks it for
// anything before it had the chance to say so
const answered = Vue.observable({ epoch: -1 })
const there = () => {
  const { state, getters } = app.store
  return !!getters['user/getServerAddress'] && getters.nhServerFeaturesOn && (answered.epoch === state.nhCacheEpoch || state.nhSettings.nhServerMode === 'show')
}
const waiting = new Set()

// Asks NanoHive's server for something now, or as soon as it has been found. A theme can put any feature on the first screen,
// and that one is there before the server has answered
export function onceThere(ask) {
  if (there()) ask()
  else waiting.add(ask)
}

export function askServer(attempt = 0) {
  const { state, commit } = app.store
  const epoch = state.nhCacheEpoch
  // A request left over from before a server switch doesn't block the new server's
  if (asking && askedFor === epoch) return
  // Nothing to ask until there's a server; signing in asks again
  if (!state.user.serverConnectionConfig?.address) return
  asking = true
  askedFor = epoch
  checkedAt = Date.now()
  // Repeats by itself below, so it never opens the Cloudflare login; it only waits for one that is open
  app.server
    .get('/_nh/server-config.json', { openCfLogin: false })
    .then((config) => {
      if (state.nhCacheEpoch !== epoch) return
      commit('setNhServerConfig', config)
      found('present')
    })
    .catch((error) => {
      if (state.nhCacheEpoch !== epoch) return
      commit('setNhServerConfig', {})
      // 404 means the server has no NanoHive backend. Any other failure (no signal, Cloudflare not ready, a server error)
      // says nothing about that, so the answer stays unknown and it is asked again instead of sticking until a restart
      if (error?.status === 404) found('absent', 'server-config.json answered 404')
      else if (attempt < 3) setTimeout(() => askServer(attempt + 1), [15000, 45000, 120000][attempt])
    })
    .then(() => {
      if (askedFor === epoch) asking = false
      answered.epoch = epoch
    })
}

// A change is written to the in-app logs, so a wrong "absent" (a proxy or Cloudflare rule can also answer 404) can be seen there
function found(value, why = '') {
  if (app.store.state.nhBackend === value) return
  app.store.commit('setNhBackend', value)
  AbsLogger.info({ tag: 'nanohive', message: `NanoHive server backend ${value}${why ? ` (${why})` : ''}` })
}

export function watchServer() {
  const { store, router } = app
  store.watch(app.featuresOn, (on) => on && askServer(), { immediate: true })
  store.watch(there, (now) => {
    if (!now) return
    const asks = [...waiting]
    waiting.clear()
    asks.forEach((ask) => ask())
  })

  // Which server and user all of this belongs to. A server switch or logout drops everything kept from the old one (locks,
  // ratings, series covers, photos), signing in as someone else loads that person's own settings
  store.watch(
    ({ user }) => `${user.serverConnectionConfig?.id || ''}|${user.user?.id || ''}`,
    (now, before) => {
      const [oldServer, oldUser] = before.split('|')
      const [server, user] = now.split('|')
      if ((oldServer && oldServer !== server) || (oldUser && !user)) store.commit('resetNhCaches')
      if ((user && oldUser !== user) || (oldUser && !user)) store.dispatch('loadNhSettings')
      if (server && user && app.featuresOn()) askServer()
    }
  )

  // Back to Auto while the backend is unknown: find out now rather than at the next app start
  store.watch(
    ({ nhSettings }) => nhSettings.nhServerMode,
    (mode) => mode === 'auto' && store.state.nhBackend === null && app.featuresOn() && askServer()
  )
  // The server may have gained a NanoHive backend since the last check, so look again from time to time
  router.afterEach(() => {
    if (store.state.nhBackend === 'absent' && app.featuresOn() && Date.now() - checkedAt > 60000) askServer()
  })
}
