<template>
  <div class="pk-cmds pk-cmds-book">
    <button v-if="facts.canPlay" type="button" class="pk-cmd on" @click="act.play()"><span :class="{ 'pk-blink': facts.starting }">{{ facts.playing ? 'Pause' : 'Play' }}</span></button>
    <button v-if="facts.canRead" type="button" class="pk-cmd" :class="{ on: !facts.canPlay }" @click="act.read()">Read {{ facts.format }}</button>
    <button v-if="facts.canDownload" type="button" class="pk-cmd" @click="act.download()">{{ facts.downloading ? `${Math.round(facts.downloaded || 0)}%` : 'Save' }}</button>
    <span v-else-if="facts.onPhone" class="pk-cmd pk-cmd-said"><px-icon n="smartphone" :s="20" />Saved</span>
    <button v-if="facts.missing && !facts.canPlay && !facts.canRead" type="button" class="pk-cmd on" @click="act.explainMissing()"><px-icon n="skull" :s="20" />Files missing</button>
    <button v-if="facts.canPlay || facts.canRead" type="button" class="pk-cmd" aria-label="More" @click="act.more()">More</button>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
