import background from './background.js'
import bookExtras from './book-extras.js'
import bookPage from './book-page.js'
import cards from './cards.js'
import collections from './collections.js'
import companions from './companions.js'
import connect from './connect.js'
import connection from './connection.js'
import customize from './customize.js'
import downloading from './downloading.js'
import episodes from './episodes.js'
import extras from './extras.js'
import greeting from './greeting.js'
import home from './home.js'
import inProgress from './in-progress.js'
import listTools from './list-tools.js'
import lists from './lists.js'
import logs from './logs.js'
import marks from './marks.js'
import menu from './menu.js'
import narrators from './narrators.js'
import onPhone from './on-phone.js'
import player from './player.js'
import podcasts from './podcasts.js'
import popups from './popups.js'
import rateFinished from './rate-finished.js'
import reader from './reader.js'
import recentSeries from './recent-series.js'
import search from './search.js'
import seriesHead from './series-head.js'
import settings from './settings.js'
import stats from './stats.js'
import tabs from './tabs.js'
import topBar from './top-bar.js'
import update from './update.js'

/* The parts list: everything a theme can draw. One file per part, and each says

     label, what   its name and what it is for
     fallback      the theme that fills the gap when a theme has no piece for it. Without one, the official drawing does
     optional      a theme may leave the whole part out
     layer         opens over the rest: a piece shows nothing while facts.open is no
     tile          sits in a grid the app lays out: a piece gets a box of exactly facts.width by facts.height to fill
     frame         goes around something else: a piece says where that goes with <slot />
     screen        one of the app's plainer screens. Instead of drawing it, a piece can also go around the app's own drawing:
                   <slot /> is the screen
     holds         other parts that need a place in here, or somewhere else: <theme-part name="…">
     facts         what a piece gets, as 'type · meaning'. A ? after the type: can be empty (null)
                   [{ … }] is a list, { … } something with facts of its own, or nothing (null)
                   types: id, text, texts, number, seconds, percent, yes/no, picture, pictures, time
     act           what a piece has to offer. Each has a label and says what it does, and can have
                     of        the list it belongs to: call it with the id of the entry
                     when      when it applies: (facts) => yes/no, or (entry, facts) for a list
                     needs     { name: 'type · meaning' }  what you have to tell it, in this order (after the id). Types as above,
                               or 'one of a, b or c'
                     to        where it leads, or (entry) => that, for a piece that uses a link instead: <nuxt-link to="…">
                     or        another action that does the same: a piece has to offer one of the two
                     optional  a piece may leave it out
     states        example data for every state the part can be in

   A piece gets `facts` and `act`, and `options` with the settings its own theme lists in theme.json. Nothing else. */

// Goes up when a part is added or changes. Every theme.json says which one it was made for
//   2   signing in, settings, podcasts, downloads, logs, the e-book reader and the last pop-ups can be drawn, not only framed
//   3   "Custom themes" in the menu instead of NanoHive's switch; a download on Home; the book you are in, in a folded series; one
//       choice for the bar in the player; paragraphs; the button for updates in Settings; tidying authors where they are, and
//       reported problems next to what an admin can set, neither of them on the account any more
export const VERSION = 3

export const parts = {
  // The frame
  background,
  'top-bar': topBar,
  connection,
  downloading,
  tabs,
  menu,
  update,
  extras,
  // Home
  ...home,
  greeting,
  'in-progress': inProgress,
  'recent-series': recentSeries,
  'rate-finished': rateFinished,
  // Cards, and what NanoHive adds to them
  ...cards,
  ...marks,
  // Lists
  ...lists,
  narrators,
  'list-tools': listTools,
  // One series, book, podcast, collection or playlist
  'series-head': seriesHead,
  ...bookPage,
  ...bookExtras,
  ...episodes,
  ...collections,
  ...search,
  // You
  ...stats,
  customize,
  companions,
  // Pop-ups
  ...popups,
  // The player
  ...player,
  // Signing in, the settings, podcasts, what is on this phone, and reading
  ...connect,
  ...settings,
  ...podcasts,
  ...onPhone,
  ...logs,
  ...reader
}
