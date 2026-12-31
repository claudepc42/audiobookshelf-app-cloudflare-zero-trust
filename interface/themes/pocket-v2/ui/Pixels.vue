<template>
  <!-- A cover in very big pixels, as large as the room it gets. It is drawn small onto the canvas each time, and nothing of it is kept -->
  <canvas ref="picture" class="p2-pixels" />
</template>

<script>
import { followCover } from '@/interface/kit'
import { DOTS } from '../filters'

// How many pixels the picture is across
const ACROSS = 96

export default {
  name: 'PxPixels',
  props: { cover: { type: String, default: '' } },
  watch: {
    cover: { immediate: true, handler: 'follow' }
  },
  mounted() {
    this.eye = new ResizeObserver(() => this.draw())
    this.eye.observe(this.$el)
  },
  destroyed() {
    this.eye.disconnect()
    this.unfollow?.()
  },
  methods: {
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
      const { picture } = this.$refs
      if (!picture) return
      const wide = picture.clientWidth || 352
      const high = picture.clientHeight || 172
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
    }
  }
}
</script>
