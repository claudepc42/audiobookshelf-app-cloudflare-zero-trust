<template>
  <div class="p2-box p2-news">
    <button type="button" class="p2-ib" aria-label="Close" @click="act.later()"><px-icon n="close" /></button>
    <p><b>Update available: CF-ZT {{ facts.version }}</b>A newer version of this app is ready.</p>
    <div><px-button small word="What’s new" @click="act.show()" /><button type="button" class="p2-link" @click="act.skip()">Remind me next version</button></div>
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'

export default { components: { PxButton, PxIcon }, props: ['facts', 'act', 'options'] }
</script>
