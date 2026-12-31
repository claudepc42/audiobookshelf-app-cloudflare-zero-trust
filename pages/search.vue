<template>
  <div id="nh-search-page" class="w-full h-full">
    <div class="px-4 py-6">
      <ui-text-input ref="input" v-model="search" @input="updateSearch" borderless :placeholder="$strings.ButtonSearch" bg="white bg-opacity-10" rounded="md" prepend-icon="search" text-size="base" clearable class="w-full text-lg" />
    </div>
    <div class="w-full overflow-x-hidden overflow-y-auto search-content px-4" @click.stop>
      <div v-show="isFetching" class="w-full py-8 flex justify-center">
        <p class="text-lg text-fg-muted">{{ $strings.MessageFetching }}</p>
      </div>
      <div v-if="!isFetching && lastSearch && !totalResults" class="w-full py-8 flex justify-center">
        <p class="text-lg text-fg-muted">{{ $strings.MessageNoItemsFound }}</p>
      </div>
      <p v-if="bookResults.length" class="font-semibold text-sm mb-1">{{ $strings.LabelBooks }}</p>
      <template v-for="item in bookResults">
        <div :key="item.libraryItem.id" class="w-full h-16 py-1 relative">
          <nuxt-link :to="`/item/${item.libraryItem.id}`">
            <cards-item-search-card :library-item="item.libraryItem" :search="lastSearch" />
          </nuxt-link>
          <theme-part name="search-copies" :of="copiesOf(item)" />
          <theme-part name="rating-mark" :of="{ place: 'search', book: item.libraryItem.id }" />
        </div>
      </template>

      <p v-if="podcastResults.length" class="font-semibold text-sm mb-1 mt-2">{{ $strings.LabelPodcasts }}</p>
      <template v-for="item in podcastResults">
        <div :key="item.libraryItem.id" class="text-fg select-none relative py-1">
          <nuxt-link :to="`/item/${item.libraryItem.id}`">
            <cards-item-search-card :library-item="item.libraryItem" :search="lastSearch" />
          </nuxt-link>
          <theme-part name="search-copies" :of="copiesOf(item)" />
        </div>
      </template>

      <p v-if="episodeResults.length" class="font-semibold text-sm mb-1 mt-2">{{ $strings.HeaderEpisodes }}</p>
      <template v-for="item in episodeResults">
        <div :key="item.libraryItem.recentEpisode.id" class="text-fg select-none relative py-1">
          <nuxt-link :to="`/item/${item.libraryItem.id}/${item.libraryItem.recentEpisode.id}`">
            <cards-episode-search-card :episode="item.libraryItem.recentEpisode" :library-item="item.libraryItem" />
          </nuxt-link>
          <theme-part name="search-copies" :of="copiesOf(item)" />
        </div>
      </template>

      <p v-if="seriesResults.length" class="font-semibold text-sm mb-1 mt-2">{{ $strings.LabelSeries }}</p>
      <template v-for="seriesResult in seriesResults">
        <div :key="seriesResult.series.id" class="w-full h-16 py-1 relative cursor-pointer" @click="goToFiltered(seriesResult._libraryId, `/bookshelf/series/${seriesResult.series.id}`)">
          <cards-series-search-card :series="seriesResult.series" :book-items="seriesResult.books" />
          <theme-part name="search-copies" :of="copiesOf(seriesResult)" />
        </div>
      </template>

      <p v-if="authorResults.length" class="font-semibold text-sm mb-1 mt-2">{{ $strings.LabelAuthors }}</p>
      <template v-for="authorResult in authorResults">
        <div :key="authorResult.id" class="w-full h-14 py-1 relative cursor-pointer" @click="goToFiltered(authorResult._libraryId, `/bookshelf/library?filter=authors.${$encode(authorResult.id)}`)">
          <cards-author-search-card :author="authorResult" />
          <theme-part name="search-copies" :of="copiesOf(authorResult)" />
        </div>
      </template>

      <p v-if="narratorResults.length" class="font-semibold text-sm mb-1 mt-2">{{ $strings.LabelNarrators }}</p>
      <template v-for="narrator in narratorResults">
        <div :key="narrator.name" class="w-full h-14 py-1 relative cursor-pointer" @click="goToFiltered(narrator._libraryId, `/bookshelf/library?filter=narrators.${$encode(narrator.name)}`)">
          <cards-narrator-search-card :narrator="narrator.name" />
          <theme-part name="search-copies" :of="copiesOf(narrator)" />
        </div>
      </template>

      <p v-if="tagResults.length" class="font-semibold text-sm mb-1 mt-2">{{ $strings.LabelTags }}</p>
      <template v-for="tag in tagResults">
        <div :key="tag.name" class="w-full h-14 py-1 relative cursor-pointer" @click="goToFiltered(tag._libraryId, `/bookshelf/library?filter=tags.${$encode(tag.name)}`)">
          <cards-tag-search-card :tag="tag.name" />
          <theme-part name="search-copies" :of="copiesOf(tag)" />
        </div>
      </template>
    </div>
  </div>
</template>

<script>
import { searchFor } from '@/interface/engine/search'

export default {
  data() {
    return {
      search: null,
      searchTimeout: null,
      lastSearch: null,
      isFetching: false,
      bookResults: [],
      podcastResults: [],
      episodeResults: [],
      seriesResults: [],
      authorResults: [],
      narratorResults: [],
      tagResults: []
    }
  },
  computed: {
    currentLibraryId() {
      return this.$store.state.libraries.currentLibraryId
    },
    bookCoverAspectRatio() {
      return this.$store.getters['libraries/getBookCoverAspectRatio']
    },
    totalResults() {
      return this.bookResults.length + this.seriesResults.length + this.authorResults.length + this.podcastResults.length + this.narratorResults.length + this.tagResults.length + this.episodeResults.length
    }
  },
  methods: {
    async runSearch(value) {
      if (this.isFetching && this.lastSearch === value) return

      this.lastSearch = value
      this.$store.commit('globals/setLastSearch', value)

      if (!this.lastSearch) {
        this.bookResults = []
        this.podcastResults = []
        this.episodeResults = []
        this.seriesResults = []
        this.authorResults = []
        this.narratorResults = []
        this.tagResults = []
        return
      }
      this.isFetching = true
      const results = await searchFor(value)
      if (value !== this.lastSearch) {
        console.log(`runSearch: New search was made for ${this.lastSearch} - results are from ${value}`)
        return
      }

      this.isFetching = false
      Object.assign(this, results)
    },
    updateSearch(val) {
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => {
        this.runSearch(val)
      }, 500)
    },
    // Filter/series links assume the CURRENT library context — a
    // cross-library result whose _libraryId differs needs the active
    // library switched first, or the destination page would show the
    // wrong library's data (or a series id that doesn't even exist there).
    async goToFiltered(libraryId, path) {
      if (libraryId && libraryId !== this.currentLibraryId) {
        await this.$store.dispatch('libraries/fetch', libraryId)
      }
      this.$router.push(path)
    },
    // Where a hit leads, and the copies of it in other libraries
    pathOf(hit) {
      if (hit.libraryItem) return `/item/${hit.libraryItem.id}${hit.libraryItem.recentEpisode ? `/${hit.libraryItem.recentEpisode.id}` : ''}`
      if (hit.series) return `/bookshelf/series/${hit.series.id}`
      const kind = this.authorResults.includes(hit) || hit.id ? 'authors' : this.narratorResults.includes(hit) ? 'narrators' : 'tags'
      return `/bookshelf/library?filter=${kind}.${this.$encode(hit.id || hit.name)}`
    },
    copiesOf(hit) {
      return {
        library: hit._libraryName,
        copies: hit._copies?.map((copy) => ({ id: copy.libraryItem?.id || copy.series?.id || copy.id, library: copy._libraryName, path: copy.libraryItem ? this.pathOf(copy) : '', go: () => this.goToFiltered(copy._libraryId, this.pathOf(copy)) }))
      }
    },
    setFocus() {
      setTimeout(() => {
        if (this.$refs.input) {
          this.$refs.input.focus()
        }
      }, 100)
    }
  },
  mounted() {
    if (this.$store.state.globals.lastSearch) {
      this.search = this.$store.state.globals.lastSearch
      this.runSearch(this.search)
    } else {
      this.$nextTick(this.setFocus())
    }
  }
}
</script>

<style>
.search-content {
  height: calc(100% - 108px);
  max-height: calc(100% - 108px);
}
</style>
