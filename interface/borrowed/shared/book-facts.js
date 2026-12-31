import { averageOf, ratingsOn } from '@/interface/engine/ratings'
import { featuresOn } from '@/interface/loader/themes'

// What both official cards of a book know: the cover in a grid, and the row in the list view
export const uses = ['_libraryItem', 'libraryItemId', 'libraryId', 'mediaType', 'isPodcast', 'collapsedSeries', 'booksInSeries', 'displayTitle', 'orderBy', 'author', 'authorLF', 'mediaMetadata', 'media', 'bookCoverSrc', 'userProgress', 'itemIsFinished', 'numEpisodes', 'numEpisodesIncomplete', 'isMissing', 'isInvalid', 'store']

const SORTED = { addedAt: 'added', mtimeMs: 'modified', birthtimeMs: 'created', 'media.duration': 'length', size: 'size', 'media.numTracks': 'episodes' }
const percent = (part) => Math.round(Math.min(1, Math.max(0, part || 0)) * 100)

/* A folded series stands for all of its books, and the server sends which ones, in the order of the series. The one you are in is the
   one you were in last and haven't finished, or else the first one that isn't finished */
function folded({ collapsedSeries, store, author }) {
  const ids = collapsedSeries?.libraryItemIds
  if (!ids?.length) return null
  const books = ids.map((id) => ({ ...store.getters['user/getUserMediaProgress'](id), book: id }))
  const left = books.filter((one) => !one.isFinished)
  const started = left.filter((one) => one.progress || one.ebookProgress).sort((a, b) => (b.lastUpdate || 0) - (a.lastUpdate || 0))
  const here = started[0] || left[0] || books[0]
  const at = books.indexOf(here)
  // On top of the pile the one you are in, below it those that follow
  const pile = [...books.slice(at), ...books.slice(0, at).reverse()].slice(0, 3)
  return { author: author || '', covers: pile.map(({ book }) => store.getters['globals/getLibraryItemCoverSrcById'](book)), percent: left.length ? percent(here.progress || here.ebookProgress) : 0, finished: !left.length }
}

export const bookFacts = {
  id: (vm) => vm.libraryItemId || '',
  kind: (vm) => (vm._libraryItem.recentEpisode ? 'episode' : vm.collapsedSeries ? 'series' : vm.isPodcast ? 'podcast' : 'book'),
  title: (vm) => vm.displayTitle || '',
  author: (vm) => (vm.collapsedSeries ? '' : (vm.orderBy === 'media.metadata.authorNameLF' ? vm.authorLF : vm.author) || ''),
  podcast: (vm) => (vm._libraryItem.recentEpisode && vm.mediaMetadata.title) || '',
  cover: (vm) => (vm.media.coverPath ? vm.bookCoverSrc : ''),
  explicit: (vm) => !!vm.mediaMetadata.explicit,
  seconds: (vm) => vm.media.duration || 0,
  percent: (vm) => (vm.collapsedSeries ? 0 : percent(vm.userProgress?.progress || vm.userProgress?.ebookProgress)),
  finished: (vm) => vm.itemIsFinished && !vm.collapsedSeries,
  books: (vm) => vm.booksInSeries,
  numbers: (vm) => vm.collapsedSeries?.seriesSequenceList || '',
  folded,
  episode: (vm) => vm._libraryItem.recentEpisode?.episode?.replace(/^#/, '') || '',
  episodes: (vm) => (vm.isPodcast && vm.numEpisodes) || 0,
  episodesLeft: (vm) => vm.numEpisodesIncomplete,
  broken: (vm) => !!(vm.isMissing || vm.isInvalid),
  feed: (vm) => !!vm._libraryItem.rssFeed && !vm.collapsedSeries,
  rating(vm) {
    if (vm.collapsedSeries || !featuresOn() || !ratingsOn({ id: vm.libraryId, mediaType: vm.mediaType }, true)) return null
    return averageOf(vm.libraryItemId)
  },
  sortedBy: (vm) => (vm.collapsedSeries ? null : SORTED[vm.orderBy] || null),
  added: (vm) => vm._libraryItem.addedAt || null,
  modified: (vm) => vm._libraryItem.mtimeMs || null,
  created: (vm) => vm._libraryItem.birthtimeMs || null,
  size: (vm) => vm._libraryItem.size || 0
}
