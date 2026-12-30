<template>
  <div class="relative rounded-sm overflow-hidden" :style="{ height: height + 'px', width: width + 'px', maxWidth: width + 'px', minWidth: width + 'px' }">
    <div class="w-full h-full relative" :class="{ 'bg-bg': !noBg }">
      <div v-show="showCoverBg" class="absolute top-0 left-0 w-full h-full overflow-hidden rounded-sm bg-primary">
        <div class="absolute cover-bg" ref="coverBg" />
      </div>

      <img v-if="fullCoverUrl" ref="cover" :src="imgSrc" loading="lazy" @error="imageError" @load="imageLoaded" class="w-full h-full absolute top-0 left-0 z-10 duration-300 transition-opacity" :style="{ opacity: imageReady ? 1 : 0 }" :class="(showCoverBg && hasCover) || noBg ? 'object-contain' : 'object-fill'" />

      <div v-show="loading && libraryItem" class="absolute top-0 left-0 h-full w-full flex items-center justify-center">
        <p class="text-center" :style="{ fontSize: 0.75 * sizeMultiplier + 'rem' }">{{ title }}</p>
        <div class="absolute top-2 right-2">
          <widgets-loading-spinner />
        </div>
      </div>
    </div>

    <div v-if="imageFailed" class="absolute top-0 left-0 right-0 bottom-0 w-full h-full bg-red-100" :style="{ padding: placeholderCoverPadding + 'rem' }">
      <div class="w-full h-full border-2 border-error flex flex-col items-center justify-center">
        <img src="/Logo.png" loading="lazy" class="mb-2" :style="{ height: 64 * sizeMultiplier + 'px' }" />
        <p class="text-centertext-error" :style="{ fontSize: titleFontSize + 'rem' }">Invalid Cover</p>
      </div>
    </div>

    <div v-if="!hasCover" class="absolute top-0 left-0 right-0 bottom-0 w-full h-full flex items-center justify-center z-10" :style="{ padding: placeholderCoverPadding + 'rem' }">
      <div>
        <p class="text-centertruncate leading-none origin-center" style="color: rgb(247 223 187); font-size: 0.8rem" :style="{ transform: `scale(${sizeMultiplier})` }">{{ titleCleaned }}</p>
      </div>
    </div>
    <div v-if="!hasCover" class="absolute left-0 right-0 w-full flex items-center justify-center z-10" :style="{ padding: placeholderCoverPadding + 'rem', bottom: authorBottom + 'rem' }">
      <p class="text-centertruncate leading-none origin-center" style="color: rgb(247 223 187); opacity: 0.75; font-size: 0.6rem" :style="{ transform: `scale(${sizeMultiplier})` }">{{ authorCleaned }}</p>
    </div>
  </div>
</template>

<script>
import { Capacitor } from '@capacitor/core'
import { scheduleCoverRetry, isOffline } from '@/plugins/imageRetry'

const MAX_RETRIES = 5

export default {
  props: {
    libraryItem: {
      type: Object,
      default: () => {}
    },
    width: {
      type: Number,
      default: 120
    },
    bookCoverAspectRatio: Number,
    downloadCover: String,
    raw: Boolean,
    noBg: Boolean
  },
  data() {
    return {
      loading: true,
      imageFailed: false,
      showCoverBg: false,
      imageReady: false,
      retryCount: 0,
      cancelRetry: null,
      // What the <img> shows: the saved copy of the cover (object URL) or, when it could not be saved, the live URL.
      // Empty until $coverCache has found it (a moment, since saved copies are on the phone).
      resolvedSrc: null
    }
  },
  watch: {
    cover() {
      this.imageFailed = false
      this.retryCount = 0
    },
    // Immediate: also runs when the card is first built
    fullCoverUrl: {
      immediate: true,
      handler(url) {
        this.startCover(url)
      }
    }
  },
  computed: {
    isLocal() {
      if (!this.libraryItem) return false
      return this.libraryItem.isLocal
    },
    localCover() {
      return this.libraryItem?.coverContentUrl || null
    },
    squareAspectRatio() {
      return this.bookCoverAspectRatio === 1
    },
    height() {
      return this.width * this.bookCoverAspectRatio
    },
    media() {
      if (!this.libraryItem) return {}
      return this.libraryItem.media || {}
    },
    mediaMetadata() {
      return this.media.metadata || {}
    },
    title() {
      return this.mediaMetadata.title || 'No Title'
    },
    titleCleaned() {
      if (this.title.length > 60) {
        return this.title.slice(0, 57) + '...'
      }
      return this.title
    },
    authors() {
      return this.mediaMetadata.authors || []
    },
    author() {
      return this.authors.map((au) => au.name).join(', ')
    },
    authorCleaned() {
      if (this.author.length > 30) {
        return this.author.slice(0, 27) + '...'
      }
      return this.author
    },
    placeholderUrl() {
      return '/book_placeholder.jpg'
    },
    fullCoverUrl() {
      if (this.isLocal) {
        if (this.localCover) return Capacitor.convertFileSrc(this.localCover)
        return this.placeholderUrl
      }
      if (this.downloadCover) return this.downloadCover
      if (!this.libraryItem) return null
      var store = this.$store || this.$nuxt.$store
      return store.getters['globals/getLibraryItemCoverSrc'](this.libraryItem, this.placeholderUrl, this.raw)
    },
    // A live URL gets a retry counter added, so the browser makes a new request after a failed load
    imgSrc() {
      const src = this.resolvedSrc
      if (!src) return undefined
      if (!this.retryCount || src.startsWith('blob:')) return src
      return `${src}${src.includes('?') ? '&' : '?'}retry=${this.retryCount}`
    },
    cover() {
      return this.media.coverPath || this.placeholderUrl
    },
    hasCover() {
      return (!!this.media.coverPath && !this.isLocal) || this.localCover || this.downloadCover
    },
    sizeMultiplier() {
      var baseSize = this.squareAspectRatio ? 128 : 96
      return this.width / baseSize
    },
    titleFontSize() {
      return 0.75 * this.sizeMultiplier
    },
    placeholderCoverPadding() {
      if (this.sizeMultiplier < 0.5) return 0
      return this.sizeMultiplier
    },
    // Saved size to use: small covers (lists, search results, collection thumbnails) take the light 500 px copy,
    // big ones (book page) the 1000 px copy. Full-screen and player views pass `raw` and get the original.
    coverTier() {
      return this.width > 160 ? 'mid' : 'card'
    },
    authorBottom() {
      return 0.75 * this.sizeMultiplier
    }
  },
  methods: {
    // Saved copy first (no request), then a freshly saved one, then the live URL; see plugins/coverCache.js
    startCover(url) {
      this.stopCover()
      this.resolvedSrc = null
      if (!url) return
      const coverCache = this.getCoverCache()
      if (!coverCache) {
        this.resolvedSrc = url
        return
      }
      this.stopCoverCb = coverCache.use(
        url,
        (src) => {
          this.resolvedSrc = src
        },
        this.coverTier
      )
    },
    // The cards in a list are mounted by hand with no parent (bookshelfCardsHelpers.js), so `this.$coverCache` is
    // undefined for the covers on them (Nuxt reads it from the root component). Same way around it as in GroupCover.
    getCoverCache() {
      return this.$coverCache || (typeof window !== 'undefined' && window.$nuxt ? window.$nuxt.$coverCache : null)
    },
    stopCover() {
      if (this.stopCoverCb) this.stopCoverCb()
      this.stopCoverCb = null
    },
    setCoverBg() {
      if (this.$refs.coverBg && this.resolvedSrc) {
        this.$refs.coverBg.style.backgroundImage = `url("${this.resolvedSrc}")`
      }
    },
    imageLoaded() {
      this.loading = false
      this.$nextTick(() => {
        this.imageReady = true
      })
      if (!this.noBg && this.$refs.cover && this.cover !== this.placeholderUrl) {
        var { naturalWidth, naturalHeight } = this.$refs.cover
        var aspectRatio = naturalHeight / naturalWidth
        var arDiff = Math.abs(aspectRatio - this.bookCoverAspectRatio)

        // If image aspect ratio is <= 1.45 or >= 1.75 then use cover bg, otherwise stretch to fit
        if (arDiff > 0.15) {
          this.showCoverBg = true
          this.$nextTick(this.setCoverBg)
        } else {
          this.showCoverBg = false
        }
      }

      // Shown from the live URL (the copy could not be saved earlier): try to save one for next time
      if (!this.isLocal && !this.downloadCover && this.resolvedSrc && !this.resolvedSrc.startsWith('blob:')) this.getCoverCache()?.remember(this.fullCoverUrl, this.coverTier)

      this.$emit('imageLoaded', this.fullCoverUrl)
    },
    imageError(err) {
      console.error('ImgError', err)
      // The saved copy itself would not load: forget it and use the live cover
      if (this.resolvedSrc && this.resolvedSrc.startsWith('blob:')) {
        this.getCoverCache()?.forget(this.fullCoverUrl)
        this.resolvedSrc = this.fullCoverUrl
        return
      }
      // Server covers can fail only because the connection dropped (dead zone), and a failed image is
      // never re-requested on its own. Retry with a growing delay before showing the failed state.
      // Offline: wait for the 'online' event (onOnline) instead of sending requests that cannot succeed.
      // The retry timer is shared with the other places showing the same cover (plugins/imageRetry.js).
      if (!this.isLocal && !this.downloadCover && this.retryCount < MAX_RETRIES && !isOffline()) {
        if (this.cancelRetry) this.cancelRetry()
        this.cancelRetry = scheduleCoverRetry(this.fullCoverUrl, this.retryCount, () => {
          this.retryCount++
        })
        return
      }
      this.loading = false
      this.imageFailed = true
    },
    // The connection came back: give a cover that ran out of retries a fresh start
    onOnline() {
      if (!this.imageFailed) return
      this.imageFailed = false
      this.loading = true
      this.retryCount++
      // Start over: with the connection back, the copy can be saved now
      this.startCover(this.fullCoverUrl)
    }
  },
  mounted() {
    window.addEventListener('online', this.onOnline)
  },
  beforeDestroy() {
    if (this.cancelRetry) this.cancelRetry()
    this.stopCover()
    window.removeEventListener('online', this.onOnline)
  }
}
</script>

