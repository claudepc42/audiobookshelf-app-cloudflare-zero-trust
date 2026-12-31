<template>
  <!-- A line of a list: a picture, two lines of text, how far you are, and what can be done with it. A slot `below` is for links of
       their own under the text -->
  <li class="p2-row" :class="{ on: here, 'p2-row-broken': broken, 'p2-row-more': $slots.below }" :data-entry="id">
    <button type="button" class="p2-row-main" @click="$emit('open')">
      <span v-if="covers" class="p2-row-pile" :class="{ 'p2-row-one': covers.length < 2 }"><px-cover v-for="(cover, i) in covers.length ? covers.slice(0, 3) : ['']" :key="i" :src="cover" :none="none" /></span>
      <span class="p2-row-text">
        <b><i v-if="number">{{ number }}</i> {{ title }}</b>
        <small v-if="sub">{{ sub }}</small>
        <span v-if="done || pct > 0" class="p2-row-how"><template v-if="done">CLEAR!</template><px-bar v-else :pct="pct" :n="12" /><small v-if="note">{{ note }}</small></span>
        <small v-else-if="note">{{ note }}</small>
      </span>
      <span v-if="rating" class="p2-row-stars">{{ rating }}<px-sprite :rows="STAR" :u="2" /></span>
      <em v-if="badge">{{ badge }}</em>
      <slot name="marks" />
    </button>
    <button v-if="canPlay" type="button" class="p2-ib" :aria-label="playing ? $strings.ButtonPause : $strings.ButtonPlay" @click="$emit('play')"><px-icon :n="playing ? 'pause-solid' : 'play'" :class="{ 'p2-blink': starting }" /></button>
    <slot />
    <div v-if="$slots.below" class="p2-row-below"><slot name="below" /></div>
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
