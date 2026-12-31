<script>
import Official from '@/components/home/BookshelfToolbar.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'list-tools',
  popups: true,
  uses: ['page', 'seriesBookPage', 'selectedSeriesName', 'entityTitle', 'totalEntities', 'isPodcast', 'isBookLibrary', 'bookshelfListView', 'hasFilters', 'settings', 'changeView', 'showFilterModal', 'showSortModal', 'clickMenuAction', 'downloadSeries', 'canTidyAuthors', 'showTidyAuthors'],
  facts: {
    screen: (vm) => (vm.seriesBookPage ? 'one-series' : vm.page || ''),
    podcasts: (vm) => vm.isPodcast,
    title: (vm) => vm.selectedSeriesName || vm.entityTitle,
    total: (vm) => vm.totalEntities,
    hasViews: (vm) => vm.page === 'library' || vm.seriesBookPage,
    rows: (vm) => vm.bookshelfListView,
    canArrange: (vm) => vm.page === 'library',
    filtered: (vm) => vm.hasFilters,
    sortedBy: (vm) => vm.settings.mobileOrderBy || '',
    descending: (vm) => !!vm.settings.mobileOrderDesc,
    canFold: (vm) => (vm.page === 'library' && vm.isBookLibrary) || vm.seriesBookPage,
    folded: (vm) => !!(vm.seriesBookPage ? vm.settings.collapseBookSeries : vm.settings.collapseSeries),
    canDownload: (vm) => vm.seriesBookPage,
    canTidy: (vm) => !!vm.canTidyAuthors
  },
  act: (vm) => ({
    changeView: () => vm.changeView(),
    showFilter: () => (vm.showFilterModal = true),
    showSort: () => (vm.showSortModal = true),
    fold: () => vm.clickMenuAction(vm.seriesBookPage ? 'collapse_subseries' : 'collapse_series'),
    download: () => vm.downloadSeries(),
    tidy: () => (vm.showTidyAuthors = true)
  })
})
</script>
