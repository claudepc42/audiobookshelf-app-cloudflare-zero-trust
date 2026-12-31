<template>
  <!-- The small display above the buttons. When the panel is down (`low`), the buttons are out of reach: then it has two of them itself,
       to jump back and to play -->
  <div class="p2-strip" :class="{ 'p2-strip-low': low }">
    <button type="button" class="p2-strip-in" :aria-label="name" @click="$emit('press')">
      <px-cover :src="cover" />
      <span class="p2-strip-text">
        <b><span>{{ title }}</span><small v-if="low">{{ left }}</small></b>
        <px-bar v-if="pct !== null" :pct="pct" :n="24" />
      </span>
      <span v-if="!low" class="p2-strip-times"><slot /></span>
    </button>
    <template v-if="low">
      <button type="button" class="p2-raised p2-raised-back" :disabled="!back || !back.do" :aria-label="back ? back.name : 'Back'" @click="back.do()">-{{ back ? back.seconds : 10 }}</button>
      <button type="button" class="p2-raised" :disabled="!play" :aria-label="play ? play.name : $strings.ButtonPlay" @click="play.do()"><px-icon :n="play ? play.icon : 'solid'" :s="28" /></button>
    </template>
    <slot name="over" />
  </div>
</template>

<script>
import PxBar from './Bar.vue'
import PxCover from './Cover.vue'
import PxIcon from './Icon.vue'

export default {
  name: 'PxStrip',
  components: { PxBar, PxCover, PxIcon },
  /* pct: nothing when nobody knows how far it is. Only for when the panel is down: left, what stands next to the title; back,
     { seconds, name, do } (no do: it is there, but pale); play, { icon, name, do }, or nothing */
  props: { cover: { type: String, default: '' }, title: { type: String, default: '' }, pct: { type: Number, default: 0 }, name: { type: String, default: '' }, low: Boolean, left: { type: String, default: '' }, back: { type: Object, default: null }, play: { type: Object, default: null } }
}
</script>
