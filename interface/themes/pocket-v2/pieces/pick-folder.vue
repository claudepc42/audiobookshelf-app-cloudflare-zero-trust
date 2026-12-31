<template>
  <px-window :open="facts.open" :title="$strings.HeaderSelectDownloadLocation" @close="act.close()">
    <ul class="p2-crates">
      <li v-for="one in facts.folders" :key="one.id" :data-entry="one.id"><button type="button" @click="act.pick(one.id)"><px-picture :rows="one.ownStorage ? SAFE : CRATE" :u="5" /><span><b>{{ one.name }}</b><small>{{ one.ownStorage ? 'only this app' : facts.kind === 'podcast' ? 'podcasts' : 'books' }}</small></span></button></li>
    </ul>
  </px-window>
</template>

<script>
import { CRATE, SAFE } from '../pictures'
import PxPicture from '../ui/Picture.vue'
import PxWindow from '../ui/Window.vue'

export default { components: { PxPicture, PxWindow }, props: ['facts', 'act', 'options'], data: () => ({ CRATE, SAFE }) }
</script>
