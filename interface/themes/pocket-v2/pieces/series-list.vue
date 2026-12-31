<template>
  <div class="p2-list">
    <!-- Three piles next to each other -->
    <ul class="p2-stacks">
      <li v-for="one in facts.entries" :key="one.id" :data-entry="one.id">
        <button type="button" @click="act.open(one.id)">
          <px-pile :covers="one.cover ? [one.cover, ...one.covers.slice(1)] : one.covers" none="archive">
            <em>x{{ one.books }}</em>
            <em v-if="one.rating && one.rating.average" class="p2-stacks-stars">{{ one.rating.average.toFixed(1) }}<px-sprite :rows="STAR" :u="1.2" /></em>
          </px-pile>
          <b>{{ one.name }}</b>
          <px-bar :pct="one.percent" :n="9" />
        </button>
      </li>
    </ul>
    <px-end :more="facts.entries.length < facts.total" :loading="facts.loading" :none="facts.entries.length ? '' : facts.offline ? 'No connection' : 'No series yet'" @more="act.more()" />
  </div>
</template>

<script>
import { STAR } from '../sprites'
import PxBar from '../ui/Bar.vue'
import PxEnd from '../ui/End.vue'
import PxPile from '../ui/Pile.vue'
import PxSprite from '../ui/Sprite.vue'

export default { components: { PxBar, PxEnd, PxPile, PxSprite }, props: ['facts', 'act', 'options'], data: () => ({ STAR }) }
</script>
