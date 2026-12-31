import { app } from './app'
import { onceThere } from './nanohive-server'

/* What the NanoHive server knows beyond Audiobookshelf: covers and descriptions the admin gave to series, and photos of
   people. One request brings the list of what there is (nhSeriesCovers, nhSeriesDescs, nhAvatars in the store); a description
   itself is asked for when it is needed. NH source: nhScFetch(), enhancements.js:4247-4263. */
const RETRY = 60000
let asking = null
let askedFor = -1

const state = () => app.store.state
const on = () => app.store.getters.nhServerFeaturesOn
const address = () => app.store.getters['user/getServerAddress']

export function fetchExtras() {
  if (state().nhSeriesCovers || !on()) return
  // One at a time per server: a request left over from before a server switch must neither block the new server's nor fill
  // its lists. One that failed is tried again after a minute, not kept as "there is nothing"
  const epoch = state().nhCacheEpoch
  if (asking && askedFor === epoch) return
  if (Date.now() < state().nhSeriesMetaRetryAt) return
  const request = app.server
    .get('/_nh/api/series-meta')
    .then((answer) => state().nhCacheEpoch === epoch && app.store.commit('setNhSeriesMeta', { covers: answer?.covers, descs: answer?.descs, avatars: answer?.avatars }))
    .catch(() => state().nhCacheEpoch === epoch && app.store.commit('setNhSeriesMetaRetryAt', Date.now() + RETRY))
    .finally(() => {
      if (asking === request) asking = null
    })
  asking = request
  askedFor = epoch
}

// For whoever shows them by itself, on whatever screen
export const needExtras = () => onceThere(fetchExtras)

// The whole address, because these are used as they are: a short one would lead to the app itself, not to the server
export function coverOfSeries(series) {
  const kind = on() && state().nhSeriesCovers?.[series]
  return kind && address() ? `${address()}/_nh/series-covers/${series}.${kind}` : null
}

export function photoOf(person) {
  // A photo you picked without being an admin never reaches the server, so it is only on this phone, and only yours
  const own = state().nhSettings.localAvatarDataUrl
  if (own && person && person === state().user.user?.id) return own
  const kind = on() && state().nhAvatars?.[person]
  return kind && address() ? `${address()}/_nh/user-avatars/${person}.${kind}` : null
}

const hasText = (series) => series && on() && state().nhSeriesDescs?.[series]
export const textOfSeries = (series) => (hasText(series) && state().nhSeriesDescText[series]) || null
export function fetchTextOfSeries(series) {
  if (!hasText(series) || state().nhSeriesDescText[series] !== undefined) return
  const keep = (text) => app.store.commit('setNhSeriesDescText', { seriesId: series, text })
  keep('')
  app.server
    .get(`/_nh/series-desc/${series}.txt`)
    .then((text) => keep(String(text || '').trim()))
    // The next visit may try again
    .catch(() => keep(undefined))
}
