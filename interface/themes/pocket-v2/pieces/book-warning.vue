<template>
  <p class="p2-box p2-warn"><b>!</b><span>{{ text }}</span></p>
</template>

<script>
export default {
  props: ['facts', 'act', 'options'],
  computed: {
    // The app's own words. It has none for the last one that say what it means
    text() {
      const { other, from } = this.facts
      if (other === 'server') return this.$getString('MessageMediaLinkedToADifferentServer', [from])
      return other === 'user' ? this.$strings.MessageMediaLinkedToADifferentUser : `Media is linked to a different server connection: ${from}`
    }
  }
}
</script>
