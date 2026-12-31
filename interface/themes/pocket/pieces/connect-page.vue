<template>
  <!-- The app draws the form itself. Above it, the name comes up like when you switch a console on -->
  <div class="pk-app pk-app-connect-page">
    <div class="pk-boot"><px-icon n="headphone" :s="64" /><b>Audiobookshelf</b></div>
    <slot />
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
