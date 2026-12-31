<template>
  <px-window :open="facts.open" :title="$strings.LabelSleepTimer" @close="act.close()">
    <template v-if="facts.running" #top>
      <p v-if="facts.automatic" class="p2-note">It started by itself</p>
      <div class="p2-dial"><px-step aria-label="Shorter" @step="act.less()">-</px-step><b><px-icon n="moon" :s="30" />{{ clock(facts.left) }}</b><px-step aria-label="Longer" @step="act.more()">+</px-step></div>
      <div class="p2-btns p2-btns-top"><px-button wide word="Turn it off" @click="act.cancel()" /></div>
    </template>
    <template v-if="!facts.running">
      <px-pick :options="times" @pick="act.pick($event)" />
      <ul v-if="facts.hasChapter" class="p2-picks">
        <li><button type="button" class="p2-pick" @click="act.endOfChapter()"><span class="p2-pick-name">End of the chapter</span></button></li>
      </ul>
      <form class="p2-own-time" @submit.prevent="start">
        <input v-model="own" class="p2-field" type="number" inputmode="numeric" min="1" placeholder="Minutes" aria-label="Minutes" />
        <px-button :word="$strings.LabelStart" @click="start" />
      </form>
    </template>
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxPick from '../ui/Pick.vue'
import PxStep from '../ui/Step.vue'
import PxWindow from '../ui/Window.vue'
import { clock } from '../words'

export default {
  components: { PxButton, PxIcon, PxPick, PxStep, PxWindow },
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
