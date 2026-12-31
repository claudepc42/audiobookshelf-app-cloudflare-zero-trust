<template>
  <!-- A small picture of a landscape, or of several side by side, with whoever goes along. It stands still and always looks the same -->
  <canvas ref="picture" class="p2-view" />
</template>

<script>
import { LANDS } from '../world/lands'
import { paint } from '../world/paint'
import { grid, GROUND } from '../world/pen'
import { figureOf } from '../world/who'
import { World } from '../world/world'
import { inks } from './inks'

const [WIDE, HIGH] = [84, 30]
// Which dice it is drawn with, so that there is something to see of what makes it what it is: the mill, the lighthouse, the hut
const DICE = { meadow: 413, town: 91, forest: 13, coast: 13, mountains: 154, desert: 32, castle: 58, graveyard: 752 }
const dice = (seed) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

export default {
  name: 'PxView',
  // lands: their names, see world/lands.js
  props: { lands: { type: Array, required: true }, figure: { type: Number, default: 1 }, level: { type: Number, default: 1 } },
  mounted() {
    const { picture } = this.$refs
    picture.width = WIDE
    picture.height = HIGH
    const pen = picture.getContext('2d')
    const image = pen.createImageData(WIDE, HIGH)
    const out = new Uint32Array(image.data.buffer)
    const tones = inks(this.$el)
    const part = WIDE / this.lands.length
    this.lands.forEach((name, n) => {
      const { dots } = this.draw(name)
      for (let y = 0; y < HIGH; y++) for (let x = Math.floor(n * part); x < Math.floor((n + 1) * part); x++) out[y * WIDE + x] = tones[dots[y * WIDE + x]]
    })
    pen.putImageData(image, 0, 0)
  },
  methods: {
    draw(name) {
      const world = new World({ random: dice(DICE[name] * 7919) })
      Object.assign(world, { alone: true, open: true, playing: true, share: 0.28, land: LANDS.findIndex(({ id }) => id === name) })
      world.size(WIDE, HIGH - GROUND)
      world.become(figureOf(this.figure), this.level)
      world.clear()
      for (let k = 0; k < 24; k++) world.step(1 / 60)
      const to = grid(WIDE, HIGH)
      paint(world, to, 4.2)
      return to
    }
  }
}
</script>
