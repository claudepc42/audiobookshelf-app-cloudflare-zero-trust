<template>
  <span class="p2-mark" :class="`p2-mark-${facts.place}`">{{ facts.average.toFixed(1) }}<px-sprite :rows="STAR" :u="1.5" /></span>
</template>

<script>
import { STAR } from '../sprites'
import PxSprite from '../ui/Sprite.vue'

export default { components: { PxSprite }, data: () => ({ STAR }), props: ['facts', 'act', 'options'] }
</script>
