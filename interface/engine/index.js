import { app } from './app'
import background from './background'
import ratings from './book-ratings'
import companions from './companions'
import customize from './customize'
import dates from './dates'
import finishedTools from './finished-tools'
import greeting from './greeting'
import inProgress from './in-progress'
import libraryNumbers from './library-numbers'
import lookup from './lookup'
import messages from './messages'
import { marks } from './marks'
import myPhoto from './my-photo'
import narrators from './narrators'
import question from './question'
import ranking from './ranking'
import rateFinished from './rate-finished'
import recentSeries from './recent-series'
import { report, reportForm } from './report'
import { reports, reportsList } from './reports'
import { searchCopies } from './search'
import seriesHead from './series-head'

/* NanoHive's own features, by the name of the part that shows them. Without looks, and not tied to a screen.

   Each is the logic of a Vue component without anything to draw (data, computed, methods, watch, mounted ...), plus

     facts    { name: (me) => value }  what a theme gets. `me` is the logic, `me.of` what the screen says it is about
     act      (me) => ({ name: function })  what a theme can do
     wanted   (of) => whether it should be there at all: settings, the kind of library. If not, its logic doesn't run
     shown    (me) => whether there is anything to draw right now. Its logic goes on running
     always   true: it is there in the plain official look too, as it always was

   One without any logic of its own is just looked at: its `me` only has `of`.

   What each fact and action means is on the parts list. */
export const features = {
  background,
  // Room for what a theme needs for itself, such as buttons that are always there
  extras: { facts: { backSeconds: () => app.store.getters.getJumpBackwardsTime }, act: () => ({}) },
  greeting,
  'in-progress': inProgress,
  'recent-series': recentSeries,
  'rate-finished': rateFinished,
  narrators,
  'series-head': seriesHead,
  lookup,
  ratings,
  dates,
  report,
  'report-form': reportForm,
  'search-copies': searchCopies,
  'finished-tools': finishedTools,
  'library-numbers': libraryNumbers,
  ranking,
  'my-photo': myPhoto,
  reports,
  'reports-list': reportsList,
  customize,
  companions,
  // Without a piece for them, the phone and the app show these in their own way
  question: { always: true, ...question },
  messages: { always: true, ...messages },
  ...marks
}
