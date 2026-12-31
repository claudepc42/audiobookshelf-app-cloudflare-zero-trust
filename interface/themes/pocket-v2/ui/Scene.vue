<template>
  <!-- The wide picture of the big player: the cover in big pixels, or a landscape, and in front of it somebody on the way through
       your book -->
  <div class="p2-scene">
    <px-pixels v-show="!open" :cover="cover" class="p2-scene-picture" />
    <px-stage ref="stage" v-bind="$attrs" :open="open" @checkpoint="say('CHECKPOINT!')" @grown="grown" />
    <p v-if="sign" class="p2-sign">{{ sign }}</p>
    <slot />
  </div>
</template>

<script>
import PxPixels from './Pixels.vue'
import PxStage from './Stage.vue'

export default {
  name: 'PxScene',
  components: { PxPixels, PxStage },
  inheritAttrs: false,
  // open: a landscape instead of the cover. Everything else goes on to the stage
  props: { cover: { type: String, default: '' }, open: Boolean },
  data: () => ({ sign: '', word: '' }),
  destroyed() {
    clearTimeout(this.signs)
  },
  methods: {
    // A word in the sky for a moment
    say(text) {
      this.sign = text
      clearTimeout(this.signs)
      this.signs = setTimeout(() => (this.sign = ''), 2600)
    },
    checkpoint() {
      this.$refs.stage.checkpoint()
    },
    // First you see how it happened, then comes the word for it
    evolve(text) {
      this.word = text
      this.$refs.stage.evolve()
    },
    grown() {
      this.say(this.word)
      this.$emit('grown')
    }
  }
}
</script>
