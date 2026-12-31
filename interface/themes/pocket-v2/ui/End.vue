<template>
  <!-- The end of a long list. It asks for more by itself as soon as you get near it -->
  <div class="p2-end">
    <p v-if="loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <px-more v-else-if="more" :word="$strings.LabelMore" @click="$emit('more')" />
    <p v-else-if="none" class="p2-note p2-note-big">{{ none }}</p>
  </div>
</template>

<script>
import PxMore from './More.vue'

export default {
  name: 'PxEnd',
  components: { PxMore },
  props: { more: Boolean, loading: Boolean, none: { type: String, default: '' } },
  mounted() {
    this.eye = new IntersectionObserver((seen) => seen.some((one) => one.isIntersecting) && this.more && !this.loading && this.$emit('more'), { root: this.$el.closest('#bookshelf-wrapper, .theme-screen'), rootMargin: '900px' })
    this.eye.observe(this.$el)
  },
  updated() {
    // Still in sight after more has come: look again
    this.eye.unobserve(this.$el)
    this.eye.observe(this.$el)
  },
  destroyed() {
    this.eye.disconnect()
  }
}
</script>
