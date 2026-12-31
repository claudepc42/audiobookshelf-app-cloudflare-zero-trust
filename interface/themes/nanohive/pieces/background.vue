<template>
  <div class="theme-wrap">
    <div id="nh-ambient-bg" :style="{ opacity: cover ? 0 : 1 }" />
    <div id="nh-home-bg" :class="{ 'nh-cinematic-item': kind === 'item', 'nh-bg-visible': !!cover }" :style="{ opacity: cover ? 1 : 0 }">
      <div v-for="(layer, i) in layers" :key="i" class="nh-bg-layer" :style="{ backgroundImage: layer.url ? `url(${layer.url})` : 'none', opacity: i === front ? 1 : 0 }" />
    </div>
  </div>
</template>

<script>
import { appVersion, followCover, memory } from '@/interface/kit'
import { extras } from '../extras'

// Checked once per start of the app, however often this piece is drawn anew
let checking = false
// A check looks so many times, a second apart, before it says that something is wrong. A cover takes 1.6 seconds to fade in
const LOOKS = 6

export default {
  props: {
    facts: { type: Object, required: true },
    options: { type: Object, required: true }
  },
  data() {
    return {
      // Cinematic background crossfade: two layers, ping-ponged so the incoming
      // cover fades in over the outgoing one. Mirrors NH source's setHomeBg()
      // (enhancements.js) rather than a single swapped background-image.
      layers: [{ url: null }, { url: null }],
      front: -1
    }
  },
  computed: {
    // NH source: manageCinematic() cinematicBg off-switch (enhancements.js:3004). Item detail + series detail
    // get the darker "item" treatment, home and the remaining library/settings pages the lighter "home" one
    kind() {
      return this.options.cinematicBg === false ? null : this.facts.kind
    },
    cover() {
      return this.kind ? this.facts.cover : null
    }
  },
  watch: {
    cover: {
      immediate: true,
      handler(url) {
        this.setBg(url)
      }
    }
  },
  methods: {
    // The background picture comes from the saved copy of the cover when there is one (no request), and from
    // the live URL only when it could not be saved. A CSS background cannot report a failed load or retry, so
    // it must never be pointed at a live URL directly if a saved copy can stand in.
    setBg(url) {
      if (!url || this.source === url) return
      this.source = url
      if (this.stopFollowing) this.stopFollowing()
      this.stopFollowing = followCover(url, (src) => this.applyBg(src), 'full')
    },
    applyBg(src) {
      if (!src || this.layers[this.front]?.url === src) return
      const next = this.front === 0 ? 1 : 0
      this.$set(this.layers, next, { url: src })
      this.front = next
    },
    // True if the cinematic background is either not attempting to show anything
    // right now (nothing to check), or is actually rendering correctly. A picture
    // that is still on its way says nothing about this device either. False
    // means NanoHive's blur/backdrop-filter effects aren't working on this device
    // — either the WebView doesn't support the CSS at all, or a cover was set but
    // never actually painted (some other silent failure).
    works() {
      if (!CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) return false
      if (!this.cover || this.front < 0) return true
      const home = document.getElementById('nh-home-bg')
      const layer = home?.querySelectorAll('.nh-bg-layer')[this.front]
      return !!layer && getComputedStyle(layer).backgroundImage !== 'none' && parseFloat(getComputedStyle(home).opacity) >= 0.5
    },
    // Said once per version of the app, and never at the first no: that can be a cover that is just fading in
    async checkAndWarn() {
      const KEY = 'nh-compat-warned-version'
      if (extras.warning || (await memory.get(KEY)) === appVersion()) return
      for (let look = 1; look <= LOOKS; look++) {
        if (this._isDestroyed || this.works()) return
        if (look < LOOKS) await new Promise((done) => setTimeout(done, 1000))
      }
      extras.warning = true
      await memory.set(KEY, appVersion())
    }
  },
  mounted() {
    if (checking) return
    checking = true
    // Twice rather than once: at the first check there may be no cover to look at yet
    setTimeout(this.checkAndWarn, 15000)
    setTimeout(this.checkAndWarn, 60000)
  },
  beforeDestroy() {
    if (this.stopFollowing) this.stopFollowing()
  }
}
</script>
