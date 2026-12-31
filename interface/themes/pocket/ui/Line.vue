<template>
  <!-- A line of a list: a picture, two lines of text, how far you are, and what can be done with it -->
  <li class="pk-row" :class="{ on: here, 'pk-row-broken': broken }" :data-entry="id">
    <button type="button" class="pk-row-main" @click="$emit('open')">
      <span v-if="covers" class="pk-row-pile" :class="{ 'pk-row-one': covers.length < 2 }"><px-cover v-for="(cover, i) in covers.length ? covers.slice(0, 3) : ['']" :key="i" :src="cover" :none="none" /></span>
      <span class="pk-row-text">
        <b><i v-if="number">{{ number }}</i> {{ title }}</b>
        <small v-if="sub">{{ sub }}</small>
        <span v-if="done || pct > 0" class="pk-row-how"><template v-if="done">CLEAR!</template><px-bar v-else :pct="pct" :n="12" /><small v-if="note">{{ note }}</small></span>
        <small v-else-if="note">{{ note }}</small>
      </span>
      <span v-if="rating" class="pk-row-stars">{{ rating }}<px-sprite :rows="STAR" :u="2" /></span>
      <em v-if="badge">{{ badge }}</em>
      <slot name="marks" />
    </button>
    <button v-if="canPlay" type="button" class="pk-ib" :aria-label="playing ? 'Pause' : 'Play'" @click="$emit('play')"><px-icon :n="playing ? 'pause-solid' : 'play'" :class="{ 'pk-blink': starting }" /></button>
    <slot />
  </li>
</template>

<script>
import { STAR } from '../sprites'
import PxBar from './Bar.vue'
import PxCover from './Cover.vue'
import PxIcon from './Icon.vue'
import PxSprite from './Sprite.vue'

export default {
  name: 'PxLine',
  components: { PxBar, PxCover, PxIcon, PxSprite },
  props: { id: { type: [String, Number], default: null }, covers: { type: Array, default: null }, none: { type: String, default: 'headphone' }, number: { type: String, default: '' }, title: { type: String, default: '' }, sub: { type: String, default: '' }, note: { type: String, default: '' }, pct: { type: Number, default: 0 }, done: Boolean, rating: { type: [String, Number], default: '' }, badge: { type: String, default: '' }, here: Boolean, broken: Boolean, canPlay: Boolean, playing: Boolean, starting: Boolean },
  data: () => ({ STAR })
}
</script>
