<template>
  <!-- A cable between what you hold in your hand and the server, and what goes through it -->
  <div class="p2-cable" :class="[`p2-cable-${state}`, { 'p2-cable-in': arriving }]" aria-live="polite">
    <px-picture :rows="CONSOLE" :u="3" />
    <span class="p2-cable-line"><template v-if="state === 'busy'"><i v-for="n in 3" :key="n" :style="{ animationDelay: `${(n - 3) * 0.7}s` }"><px-picture :rows="PACKET" :u="2" /></i></template><b v-else-if="state === 'failed'">!</b></span>
    <px-picture :rows="SERVER" :u="3" />
    <small v-if="says">{{ says }}</small>
  </div>
</template>

<script>
import { CONSOLE, PACKET, SERVER } from '../pictures'
import PxPicture from './Picture.vue'

export default {
  name: 'PxCable',
  components: { PxPicture },
  // state: idle, busy, failed or off (no network). arriving: it comes from the server. says: stands below the line, so nothing moves for it
  props: { state: { type: String, default: 'idle' }, arriving: Boolean, says: { type: String, default: '' } },
  data: () => ({ CONSOLE, PACKET, SERVER })
}
</script>
