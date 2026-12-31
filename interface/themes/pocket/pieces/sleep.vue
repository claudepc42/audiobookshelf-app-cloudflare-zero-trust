<template>
  <px-window :open="facts.open" title="Sleep timer" @close="act.close()">
    <template v-if="facts.running" #top>
      <p v-if="facts.automatic" class="pk-note">It started by itself</p>
      <div class="pk-dial"><button type="button" class="pk-cmd" aria-label="Shorter" @click="act.less()">-</button><b><px-icon n="moon" :s="30" />{{ clock(facts.left) }}</b><button type="button" class="pk-cmd" aria-label="Longer" @click="act.more()">+</button></div>
      <div class="pk-row-of pk-win-top"><button type="button" class="pk-cmd on" @click="act.cancel()">Turn it off</button></div>
    </template>
    <template v-if="!facts.running">
      <px-pick :options="times" @pick="act.pick($event)" />
      <ul v-if="facts.hasChapter" class="pk-picks">
        <li><button type="button" class="pk-pick" @click="act.endOfChapter()"><span class="pk-pick-name">End of the chapter</span></button></li>
      </ul>
      <form class="pk-row-of pk-win-top" @submit.prevent="start">
        <input v-model="own" class="pk-field" type="number" inputmode="numeric" min="1" placeholder="Minutes" aria-label="Minutes" />
        <button type="button" class="pk-cmd" @click="start">Start</button>
      </form>
    </template>
  </px-window>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'
import { clock } from '../words'

export default {
  components: { PxIcon, PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  data: () => ({ own: '' }),
  computed: {
    times() {
      return this.facts.choices.map((choice) => ({ ...choice, name: `${choice.id} minutes` }))
    }
  },
  methods: {
    clock,
    start() {
      if (Number(this.own) > 0) this.act.set(Number(this.own))
    }
  }
}
</script>
