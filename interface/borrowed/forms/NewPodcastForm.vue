<script>
import Official from '@/components/forms/NewPodcastForm.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'podcast-form',
  carries: ['podcast', 'selectedFolderId', 'fullPath'],
  logic: {
    methods: {
      init() {
        if (!this.takesOver()) Official.methods.init.call(this)
      }
    }
  },
  uses: ['init', 'podcast', 'selectedFolderId', 'fullPath', 'folderItems', 'processing', 'titleUpdated', 'folderUpdated', 'submit'],
  facts: {
    title: (vm) => vm.podcast.title || '',
    author: (vm) => vm.podcast.author || '',
    feed: (vm) => vm.podcast.feedUrl || '',
    genres: (vm) => vm.podcast.genres.map((name) => ({ id: name, name })),
    text: (vm) => vm.podcast.description || '',
    picture: (vm) => vm.podcast.imageUrl || '',
    folders: (vm) => vm.folderItems.map(({ value, text }) => ({ id: value, name: text, chosen: value === vm.selectedFolderId })),
    path: (vm) => vm.fullPath || '',
    autoDownload: (vm) => !!vm.podcast.autoDownloadEpisodes,
    busy: (vm) => vm.processing
  },
  act: (vm) => ({
    typeTitle(text) {
      vm.podcast.title = text
      vm.titleUpdated()
    },
    typeAuthor: (text) => (vm.podcast.author = text),
    typeText: (text) => (vm.podcast.description = text),
    addGenre(name) {
      const genre = String(name || '').trim()
      if (genre && !vm.podcast.genres.includes(genre)) vm.podcast.genres = [...vm.podcast.genres, genre]
    },
    removeGenre: (id) => (vm.podcast.genres = vm.podcast.genres.filter((genre) => genre !== id)),
    pickFolder(id) {
      vm.selectedFolderId = id
      vm.folderUpdated()
    },
    toggleAutoDownload: () => (vm.podcast.autoDownloadEpisodes = !vm.podcast.autoDownloadEpisodes),
    create: () => vm.submit()
  })
})
</script>
