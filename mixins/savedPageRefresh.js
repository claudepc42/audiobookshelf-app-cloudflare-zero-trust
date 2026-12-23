// For pages filled from saved copies (see utils/responseCache.js): watchFresh() hands over the server's newer
// answer for a request when it differs from the copy shown. Watching stops when the component is destroyed.
export default {
  methods: {
    watchFresh(url, apply) {
      // A slow first load can finish after the user has already left the page
      if (this._isDestroyed) return
      if (!this.freshWatches) this.freshWatches = new Map()
      this.freshWatches.get(url)?.()
      this.freshWatches.set(url, this.$nativeHttp.watch(url, apply))
    },
    stopWatchingFresh() {
      this.freshWatches?.forEach((stop) => stop())
      this.freshWatches?.clear()
    }
  },
  beforeDestroy() {
    this.stopWatchingFresh()
  }
}
