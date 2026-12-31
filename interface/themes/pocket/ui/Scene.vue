<template>
  <!-- The wide picture of the big player: the cover in big pixels, and somebody who runs from flag to flag while the chapter goes on.
       The cover is drawn small onto the canvas each time, and nothing of it is kept -->
  <div ref="scene" class="pk-scene" :class="{ 'pk-scene-on': running }">
    <canvas ref="picture" class="pk-scene-picture" />
    <div class="pk-ground" />
    <px-sprite :rows="FLAG" :u="3" class="pk-flag pk-flag-start" />
    <px-sprite :rows="FLAG" :u="3" class="pk-flag pk-flag-goal" />
    <span class="pk-runner" :style="{ left: `${8 + (dragged === null ? share : dragged) * 78}%` }">
      <b v-if="dragged !== null && says" class="pk-runner-says">{{ says(dragged) }}</b>
      <template v-for="(step, i) in RUNNER">
        <span :key="i" class="pk-step" :class="`pk-step-${i}`"><px-sprite :rows="outline(step)" :u="3" class="pk-step-back" /><px-sprite :rows="step" :u="3" class="pk-step-front" /></span>
      </template>
    </span>
    <!-- Only down here a finger moves you: press somewhere on the way, or take the runner along -->
    <button ref="lane" type="button" class="pk-lane" aria-label="Go to another place" @click="press" @pointerdown="take" @pointermove="drag" @pointerup="drop" @pointercancel="dragged = null" />
    <slot />
  </div>
</template>

<script>
import { followCover } from '@/interface/kit'
import { DOTS } from '../filters'
import { FLAG, outline, RUNNER } from '../sprites'
import PxSprite from './Sprite.vue'

// How many pixels the picture is across
const ACROSS = 96

export default {
  name: 'PxScene',
  components: { PxSprite },
  // says: turns a place on the way into a time
  props: { cover: { type: String, default: '' }, share: { type: Number, default: 0 }, running: Boolean, says: { type: Function, default: null } },
  data: () => ({ FLAG, RUNNER, dragged: null }),
  watch: {
    cover: { immediate: true, handler: 'follow' }
  },
  mounted() {
    this.eye = new ResizeObserver(() => this.draw())
    this.eye.observe(this.$refs.scene)
  },
  destroyed() {
    this.eye.disconnect()
    this.unfollow?.()
  },
  methods: {
    outline,
    follow() {
      this.unfollow?.()
      this.image = null
      this.unfollow = this.cover
        ? followCover(this.cover, (address) => {
            const image = new Image()
            image.onload = () => {
              this.image = image
              this.draw()
            }
            image.src = address
          })
        : null
      this.draw()
    },
    draw() {
      const { picture, scene } = this.$refs
      if (!picture) return
      const wide = scene.clientWidth || 352
      const high = scene.clientHeight || 172
      picture.width = ACROSS
      picture.height = Math.round((ACROSS * high) / wide)
      const pen = picture.getContext('2d')
      pen.fillStyle = '#888'
      pen.fillRect(0, 0, picture.width, picture.height)
      if (this.image) {
        // Across the whole width, a little above the middle: that is where covers have their picture
        const { width, height } = this.image
        const part = Math.min(height, (width * picture.height) / picture.width)
        pen.imageSmoothingQuality = 'high'
        pen.filter = 'contrast(1.2)'
        pen.drawImage(this.image, 0, (height - part) * 0.55, width, part, 0, 0, picture.width, picture.height)
        pen.filter = 'none'
      }
      pen.globalAlpha = 0.3
      for (let y = 0; y < picture.height; y++) {
        for (let x = 0; x < picture.width; x++) {
          const v = DOTS[y & 3][x & 3] * 17
          pen.fillStyle = `rgb(${v},${v},${v})`
          pen.fillRect(x, y, 1, 1)
        }
      }
      pen.globalAlpha = 1
    },
    // Where on the way that is, from 0 to 1
    at(event) {
      const place = this.$refs.lane.getBoundingClientRect()
      return Math.max(0, Math.min(1, ((event.clientX - place.left) / place.width - 0.12) / 0.78))
    },
    press(event) {
      if (!this.moved) this.$emit('go', this.at(event))
      this.moved = false
    },
    take(event) {
      this.moved = false
      this.from = event.clientX
      this.$refs.lane.setPointerCapture?.(event.pointerId)
    },
    drag(event) {
      if (this.from === undefined || (!this.moved && Math.abs(event.clientX - this.from) < 8)) return
      this.moved = true
      this.dragged = this.at(event)
    },
    drop() {
      if (this.dragged !== null) this.$emit('go', this.dragged)
      this.dragged = null
      this.from = undefined
    }
  }
}
</script>
