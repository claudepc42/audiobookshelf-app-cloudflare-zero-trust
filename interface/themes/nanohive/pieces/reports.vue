<template>
  <!-- NH source: nhReportsAdminRender (enhancements.js:6875-6927) -->
  <ui-btn small color="bg bg-opacity-50 flex items-center justify-between gap-2 mt-8" @click="act.open">
    Reported Problems<span class="material-symbols" style="font-size: 1.1rem">flag</span>
  </ui-btn>
</template>

<script>
export default {
  props: {
    act: { type: Object, required: true }
  }
}
</script>
