<template>
  <!-- The end of a long list. It asks for more by itself as soon as you get near it -->
  <div class="pk-end">
    <button v-if="more" ref="more" type="button" class="pk-more" @click="$emit('more')">{{ loading ? 'Loading...' : 'More' }}</button>
    <p v-else-if="loading" class="pk-note pk-note-big">Loading...</p>
    <p v-else-if="none" class="pk-note pk-note-big">{{ none }}</p>
  </div>
</template>

<script>
export default {
  name: 'PxEnd',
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
