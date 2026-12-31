import { averageOf, averageOfSeries, ratingsOn } from './ratings'
import { coverOfSeries } from './series-extras'
import { iconOf } from './collections'

/* Small things NanoHive adds to the app's cards and pages. They have no logic of their own: the card says what they are about
   (`of`), and they are there when there is something to show. */

// { book, library } for one book, { books, library } for a series. `library` is { id, mediaType }
const ratingFor = ({ book, books, library }) => {
  if (!ratingsOn(library, true)) return null
  return books ? averageOfSeries(books) : averageOf(book)
}

export const marks = {
  'finished-mark': {
    wanted: (of) => !!of.finished,
    facts: { place: (me) => me.of.place },
    act: () => ({})
  },
  'rating-mark': {
    wanted: (of) => !!ratingFor(of),
    facts: {
      place: (me) => me.of.place,
      average: (me) => ratingFor(me.of)?.average || 0,
      count: (me) => ratingFor(me.of)?.count || 0
    },
    act: () => ({})
  },
  'series-finished': {
    wanted: (of) => of.finished > 0,
    facts: { finished: (me) => me.of.finished, total: (me) => me.of.total },
    act: () => ({})
  },
  'series-length': {
    wanted: (of) => of.total > 0,
    facts: { total: (me) => me.of.total },
    act: () => ({})
  },
  'series-cover': {
    wanted: (of) => !!coverOfSeries(of.series),
    facts: { cover: (me) => coverOfSeries(me.of.series) || '' },
    act: () => ({})
  },
  'collection-icon': {
    wanted: () => true,
    facts: { icon: (me) => iconOf(me.of).icon, color: (me) => iconOf(me.of).color },
    act: () => ({})
  }
}
