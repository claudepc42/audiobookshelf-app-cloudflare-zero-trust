import { app } from './app'
import { onceThere } from './nanohive-server'

/* The stars and reviews everyone on the NanoHive server gives. One request brings all of them, kept for a minute in the store
   (nhRatingsBulk), so a page full of cards doesn't ask once per card. NH source: nhRsItems(), enhancements.js:4700-4722. */
const STALE = 60000
let asking = null

const state = () => app.store.state
const everything = () => state().nhRatingsBulk

export function fetchRatings() {
  // Before there is a server, or on one without NanoHive, there is nobody to ask
  if (!app.store.getters['user/getServerAddress'] || !app.store.getters.nhServerFeaturesOn) return
  const { nhRatingsDead, nhRatingsRetryAt, nhRatingsBulkAt } = state()
  if (nhRatingsDead && Date.now() < nhRatingsRetryAt) return
  if (everything() && Date.now() - nhRatingsBulkAt <= STALE) return
  if (asking) return
  asking = app.server
    .get('/_nh/api/ratings')
    .then((answer) => {
      if (answer?.items) app.store.commit('setNhRatingsBulk', answer.items)
    })
    // After several failures in a row it takes a break, see bumpNhRatingsBulkFails in the store
    .catch(() => app.store.commit('bumpNhRatingsBulkFails'))
    .finally(() => (asking = null))
}

// For whoever shows them by itself, on whatever screen
export const needRatings = () => onceThere(fetchRatings)

// Ratings can be switched off for everything, for cards only, and for each library. Without a choice they are on, except for
// podcasts. The admin's lock forces the switch off, so it counts here too
export function ratingsOn(library, onCards) {
  const { showRatings, showCardRatings, ratingLibs } = state().nhSettings
  if (!app.store.getters.nhServerFeaturesOn || showRatings === false || (onCards && showCardRatings === false)) return false
  return ratingsOnFor(ratingLibs, library)
}
export function ratingsOnFor(choices, library) {
  if (library && choices && typeof choices === 'object' && Object.prototype.hasOwnProperty.call(choices, library.id)) return choices[library.id] !== false
  return library?.mediaType !== 'podcast'
}

const starsOf = (ratings) => Object.values(ratings || {}).map((r) => r?.stars).filter((stars) => typeof stars === 'number')
const mean = (numbers) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length

// { average, count } of a book, or null without any
export function averageOf(book) {
  const stars = starsOf(everything()?.[book])
  return stars.length ? { average: mean(stars), count: stars.length } : null
}
// A series: the average of its books' averages, and how many of them are rated
export function averageOfSeries(books) {
  const rated = books.map(averageOf).filter(Boolean)
  return rated.length ? { average: mean(rated.map((r) => r.average)), count: rated.length } : null
}

const me = () => state().user.user?.id
export const ratedByMe = (book) => !!everything()?.[book]?.[me()]

// Saves your rating of a book. true when it worked
export async function rate(book, stars, review = '') {
  try {
    const answer = await app.server.post('/_nh/api/ratings', { itemId: book, stars, review })
    app.store.commit('patchNhRatingsBulkItem', { itemKey: book, ratings: answer?.items?.[book] || {} })
    return true
  } catch (error) {
    if (error?.status === 404) app.needsServer()
    return false
  }
}
