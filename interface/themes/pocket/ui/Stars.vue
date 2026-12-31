<template>
  <!-- With `pick` it is a row of stars to press, otherwise it only shows them -->
  <component :is="pick ? 'button' : 'span'" ref="row" :type="pick && 'button'" class="pk-stars" :class="{ 'pk-stars-pick': pick }" :aria-label="pick ? 'Your stars' : `${value} of 5 stars`" @click="press">
    <span v-for="i in 5" :key="i" class="pk-star">
      <px-sprite :rows="STAR" :u="u" class="pk-star-off" />
      <span class="pk-star-on" :style="{ width: `${part(i)}%` }"><px-sprite :rows="STAR" :u="u" /></span>
    </span>
  </component>
</template>

<script>
import { starsAt } from '@/interface/kit/stars'
import { STAR } from '../sprites'
import PxSprite from './Sprite.vue'

export default {
  name: 'PxStars',
  components: { PxSprite },
  props: { value: { type: Number, default: 0 }, u: { type: Number, default: 2 }, pick: Boolean, step: { type: Number, default: 0.5 } },
  data: () => ({ STAR }),
  methods: {
    part(i) {
      return Math.max(0, Math.min(1, this.value - i + 1)) * 100
    },
    press(event) {
      const stars = this.pick && starsAt(event, this.$refs.row, this.step)
      if (stars) this.$emit('pick', stars)
    }
  }
}
</script>
