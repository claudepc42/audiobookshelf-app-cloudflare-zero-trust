<script>
import Official from '@/pages/item/_id/index.vue'
import { coverOf } from '@/interface/engine/covers'
import { paragraphs } from '@/interface/engine/text'
import { borrow } from '@/interface/loader/borrow'
import ChaptersTable from '@/interface/borrowed/tables/ChaptersTable.vue'
import EbookFilesTable from '@/interface/borrowed/tables/ebook/EbookFilesTable.vue'
import EpisodesTable from '@/interface/borrowed/tables/podcast/EpisodesTable.vue'
import TracksTable from '@/interface/borrowed/tables/TracksTable.vue'

// Names that lead to the library, showing only what has this name
const links = (vm, kind, list) => (list || []).map((one) => ({ id: one.id || one, name: one.name || one, path: `/bookshelf/library?filter=${kind}.${vm.$encode(one.id || one)}` }))
const go = (vm, list, id) => {
  const one = list(vm).find((entry) => entry.id === id)
  if (one) vm.$router.push(one.path)
}
const narrators = (vm) => links(vm, 'narrators', vm.narrators)
const genres = (vm) => links(vm, 'genres', vm.genres)
const authors = (vm) => links(vm, 'authors', vm.bookAuthors)
const tags = (vm) => links(vm, 'tags', vm.tags)
const series = (vm) => (vm.seriesList || []).map(({ id, name, sequence }) => ({ id, name, number: sequence || '', path: `/bookshelf/series/${id}` }))

export default borrow(Official, {
  part: 'book-page',
  popups: true,
  // The page scrolls by itself, and the app remembers how far you were
  holder: { attrs: { id: 'item-page' }, class: 'w-full h-full overflow-y-auto overflow-x-hidden relative' },
  ready: (vm) => !!vm.libraryItem,
  uses: ['libraryItem', 'libraryItemId', 'mediaMetadata', 'serverLibraryItemId', 'localLibraryItemId', 'localLibraryItem', 'localLibraryItemEpisodes', 'isLocal', 'hasLocal', 'isPodcast', 'title', 'subtitle', 'isExplicit', 'isAbridged', 'progressPercent', 'useEBookProgress', 'userIsFinished', 'userTimeRemaining', 'userProgressFinishedAt', 'currentServerConnectionConfigId', 'isLocalMatchingServerAddress', 'isLocalMatchingUser', 'isLocalMatchingConnectionConfig', 'showPlay', 'playerIsPlaying', 'playerIsStartingForThisMedia', 'showRead', 'ebookFormat', 'showDownload', 'downloadItem', 'startingDownload', 'isMissing', 'narrators', 'genres', 'bookAuthors', 'podcastAuthor', 'tags', 'seriesList', 'publishedYear', 'numTracks', 'duration', 'publisher', 'itemSize', 'language', 'podcastType', 'description', 'episodes', 'numChapters', 'tracks', 'ebookFiles', 'showFullscreenCover', 'playClick', 'readBook', 'downloadClick', 'moreButtonPress', 'clickMissingButton', 'playAtTimestamp'],
  facts: {
    loading: (vm) => !vm.libraryItem,
    kind: (vm) => (vm.libraryItem && vm.isPodcast ? 'podcast' : 'book')
  },
  // What NanoHive's features on this page are about
  about: {
    'finished-mark': (vm) => ({ place: 'page', finished: !vm.isPodcast && vm.userIsFinished }),
    lookup: (vm) => (vm.isPodcast ? {} : { title: vm.title, subtitle: vm.subtitle, author: vm.bookAuthors.map(({ name }) => name).join(', ') }),
    ratings: (vm) => ({ book: vm.isPodcast ? null : vm.serverLibraryItemId, library: vm.libraryItem.libraryId }),
    dates: (vm) => (vm.isPodcast ? {} : { book: vm.serverLibraryItemId, local: vm.isLocal ? vm.localLibraryItemId : null }),
    report: (vm) => ({ book: vm.isPodcast ? null : vm.serverLibraryItemId, title: vm.title })
  },
  parts: {
    'book-cover': {
      facts: {
        cover: (vm) => coverOf(vm.libraryItem),
        title: (vm) => vm.title || '',
        percent: (vm) => Math.round(vm.progressPercent * 100),
        finished: (vm) => vm.userIsFinished
      },
      act: (vm) => ({ enlarge: () => (vm.showFullscreenCover = true) })
    },
    'book-title': {
      facts: {
        title: (vm) => vm.title || '',
        subtitle: (vm) => vm.subtitle || '',
        explicit: (vm) => vm.isExplicit,
        abridged: (vm) => vm.isAbridged
      },
      act: () => ({})
    },
    'book-warning': {
      shown: (vm) => !!vm.hasLocal && !!vm.currentServerConnectionConfigId && !(vm.isLocalMatchingServerAddress && vm.isLocalMatchingUser && vm.isLocalMatchingConnectionConfig),
      facts: {
        other: (vm) => (!vm.isLocalMatchingServerAddress ? 'server' : !vm.isLocalMatchingUser ? 'user' : 'connection'),
        from: (vm) => vm.localLibraryItem?.serverAddress || ''
      },
      act: () => ({})
    },
    'book-actions': {
      facts: {
        kind: (vm) => (vm.isPodcast ? 'podcast' : 'book'),
        canPlay: (vm) => !!vm.showPlay,
        playing: (vm) => !!vm.playerIsPlaying,
        starting: (vm) => vm.playerIsStartingForThisMedia,
        canRead: (vm) => !!vm.showRead,
        format: (vm) => vm.ebookFormat || '',
        onPhone: (vm) => !!vm.hasLocal,
        canDownload: (vm) => !!vm.showDownload,
        downloading: (vm) => !!vm.downloadItem || vm.startingDownload,
        downloaded: (vm) => (vm.downloadItem ? Math.round(vm.downloadItem.itemProgress * 100) : null),
        missing: (vm) => !!vm.isMissing
      },
      act: (vm) => ({
        play: () => vm.playClick(),
        read: () => vm.readBook(),
        download: () => vm.downloadClick(),
        more: () => vm.moreButtonPress(),
        explainMissing: () => vm.clickMissingButton()
      })
    },
    'book-progress': {
      shown: (vm) => !vm.isPodcast && vm.progressPercent > 0,
      facts: {
        percent: (vm) => Math.round(vm.progressPercent * 100),
        secondsLeft: (vm) => (vm.useEBookProgress || vm.userIsFinished ? null : vm.userTimeRemaining),
        finished: (vm) => vm.userIsFinished,
        finishedOn: (vm) => (vm.userIsFinished && vm.userProgressFinishedAt) || null
      },
      act: () => ({})
    },
    'book-facts': {
      facts: {
        narrators,
        genres,
        authors,
        podcastAuthor: (vm) => vm.podcastAuthor || '',
        series,
        tags,
        year: (vm) => String(vm.publishedYear || ''),
        seconds: (vm) => (vm.numTracks && vm.duration) || 0,
        publisher: (vm) => vm.publisher || '',
        size: (vm) => vm.itemSize,
        language: (vm) => vm.language || '',
        podcastType: (vm) => vm.podcastType || ''
      },
      act: (vm) => ({
        showNarrator: (id) => go(vm, narrators, id),
        showGenre: (id) => go(vm, genres, id),
        showAuthor: (id) => go(vm, authors, id),
        showSeries: (id) => go(vm, series, id),
        showTag: (id) => go(vm, tags, id)
      })
    },
    'book-text': {
      shown: (vm) => !!vm.description,
      // The app's own text throws the line breaks of page code away, and the paragraphs with them
      facts: { text: (vm) => vm.description, paragraphs: (vm) => paragraphs(vm.mediaMetadata.description) },
      act: () => ({})
    },
    // These have an official component of their own, see borrowed/tables
    'book-episodes': {
      shown: (vm) => vm.isPodcast,
      draw: (h, vm) => h(EpisodesTable, { props: { libraryItem: vm.libraryItem, localLibraryItemId: vm.localLibraryItemId, episodes: vm.episodes, localEpisodes: vm.localLibraryItemEpisodes, isLocal: vm.isLocal } })
    },
    'book-chapters': {
      shown: (vm) => vm.numChapters > 0,
      draw: (h, vm) => h(ChaptersTable, { props: { libraryItem: vm.libraryItem }, on: { playAtTimestamp: vm.playAtTimestamp } })
    },
    'book-tracks': {
      shown: (vm) => vm.numTracks > 0,
      draw: (h, vm) => h(TracksTable, { props: { tracks: vm.tracks, libraryItemId: vm.libraryItemId } })
    },
    'book-ebooks': {
      shown: (vm) => vm.ebookFiles.length > 0,
      draw: (h, vm) => h(EbookFilesTable, { props: { libraryItem: vm.libraryItem } })
    }
  }
})
</script>
