<template>
  <span class="pk-cover" :class="{ 'pk-cover-none': !src }">
    <img v-if="src && big" v-saved-cover:mid="src" alt="" decoding="async" @load="coverLoaded" @error="coverFailed" />
    <img v-else-if="src" v-saved-cover="src" alt="" loading="lazy" decoding="async" @load="coverLoaded" @error="coverFailed" />
    <px-icon v-else :n="none" :s="24" />
  </span>
</template>

<script>
import { coverFailed, coverLoaded } from '@/interface/kit'
import PxIcon from './Icon.vue'

// Any cover or photo in four greens. The filter is in theme.css, the picture stays what it is
export default {
  name: 'PxCover',
  components: { PxIcon },
  props: { src: { type: String, default: '' }, big: Boolean, none: { type: String, default: 'headphone' } },
  methods: { coverFailed, coverLoaded }
}
</script>
