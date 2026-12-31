<template>
  <!-- "5 more", "All 36": the thin frame below a list that isn't shown to its end -->
  <div class="p2-framed">
    <button type="button" class="p2-frame" @click="$emit('click', $event)"><span>{{ word }}</span><px-icon :n="less ? 'chevron-up' : 'chevron-down'" :s="20" /></button>
  </div>
</template>

<script>
import PxIcon from './Icon.vue'

export default {
  name: 'PxMore',
  components: { PxIcon },
  // less: everything is there, and it puts some of it away again
  props: { word: { type: String, default: '' }, less: Boolean }
}
</script>
