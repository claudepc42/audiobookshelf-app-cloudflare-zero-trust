<script>
import Official from '@/components/tables/podcast/EpisodesTable.vue'
import EpisodeRow from '@/interface/borrowed/tables/podcast/EpisodeRow.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'book-episodes',
  popups: true,
  carries: ['showFiltersModal', 'showSortModal', 'showPodcastEpisodeFeed', 'podcastFeedEpisodes', 'episodeDownloadsQueued', 'episodesDownloading'],
  uses: ['showFiltersModal', 'showSortModal', 'showPodcastEpisodeFeed', 'podcastFeedEpisodes', 'episodesSorted', 'episodesCopy', 'episodesAreFiltered', 'localEpisodeMap', 'libraryItemId', 'localLibraryItemId', 'isLocal', 'sortKey', 'sortDesc', 'sortText', 'filterKey', 'filterItems', 'episodeSortItems', 'setFilter', 'isAdminOrUp', 'fetchingRSSFeed', 'episodeDownloadsQueued', 'episodesDownloading', 'addEpisodeToPlaylist', 'showFilters', 'clickSort', 'searchEpisodes', 'clearDownloadQueue'],
  entries: (vm) =>
    vm.episodesSorted.map((episode) => ({
      id: episode.id,
      card: EpisodeRow,
      props: { episode, localEpisode: vm.localEpisodeMap[episode.id], libraryItemId: vm.libraryItemId, localLibraryItemId: vm.localLibraryItemId, isLocal: vm.isLocal, sortKey: vm.sortKey },
      on: { addToPlaylist: vm.addEpisodeToPlaylist }
    })),
  facts: {
    entries: (vm) => vm.entries,
    total: (vm) => vm.episodesCopy.length,
    filter: (vm) => vm.filterKey,
    filters: (vm) => vm.filterItems.map(({ value, text }) => ({ id: value, name: text, chosen: value === vm.filterKey })),
    filtered: (vm) => vm.filterKey !== 'all' && vm.episodesAreFiltered,
    sortedBy: (vm) => vm.sortText,
    sorts: (vm) => vm.episodeSortItems.map(({ value, text }) => ({ id: value, name: text, chosen: value === vm.sortKey })),
    descending: (vm) => !!vm.sortDesc,
    admin: (vm) => vm.isAdminOrUp,
    looking: (vm) => vm.fetchingRSSFeed,
    queued: (vm) => vm.episodeDownloadsQueued.length,
    arriving: (vm) => vm.episodesDownloading.map((episode) => episode.episodeDisplayTitle)
  },
  act: (vm) => ({
    open: (id) => vm.cardOf(id)?.goToEpisodePage(),
    play: (id) => vm.cardOf(id)?.playClick(),
    toggleFinished: (id) => vm.cardOf(id)?.toggleFinished(),
    addToPlaylist: (id) => vm.cardOf(id)?.addToPlaylist(),
    download: (id) => vm.cardOf(id)?.downloadClick(),
    showFilter: () => vm.showFilters(),
    filterBy: (id) => vm.setFilter(id),
    showSort: () => vm.clickSort(),
    // The same that happens in the app's own list of them
    async sortBy(id) {
      await vm.$hapticsImpact()
      if (id === vm.sortKey) vm.sortDesc = !vm.sortDesc
      else vm.sortKey = id
    },
    lookForNew: () => vm.searchEpisodes(),
    clearQueue: () => vm.clearDownloadQueue()
  })
})
</script>
