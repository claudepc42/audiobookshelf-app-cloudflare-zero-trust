<template>
  <!-- Like a console you have just switched on: the name comes down from above, and somebody is on the way already. The display has
       the page to itself: the phone's keyboard would lie over the buttons of the case anyway. While you type, the picture makes room -->
  <div class="p2-power-on" :class="{ 'p2-typing': typing }" @focusin="look" @focusout="look">
    <div class="p2-full-screen">
      <div class="p2-leds"><span class="p2-led p2-led-good"><i />Power</span><span class="p2-grow" /><button type="button" class="p2-led" @click="act.openProject()">About Audiobookshelf</button></div>
      <div class="p2-lcd"><div class="p2-scroll">
        <header class="p2-title-screen">
          <px-stage alone playing />
          <h1>AUDIOBOOK<br />SHELF</h1>
          <button type="button" class="p2-ib" :aria-label="$strings.ButtonHome" @click="act.goHome()"><px-icon n="chevron-left" :s="28" /></button>
        </header>
        <theme-part v-if="facts.ready" name="connect-form" />
        <p v-else class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
        <p class="p2-hub"><button type="button" class="p2-link" @click="act.openProject()">{{ $strings.MessageFollowTheProjectOnGithub }}</button><px-icon n="github" :s="26" /></p>
      </div></div>
    </div>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxStage from '../ui/Stage.vue'

// A button takes the keyboard away with it. It must not slide off under the finger that is just pressing it
const LATER = 350

export default {
  components: { PxIcon, PxStage },
  props: ['facts', 'act', 'options'],
  data: () => ({ typing: false }),
  // Windows have the whole display here, see theme.css
  mounted() {
    document.documentElement.classList.add('p2-signing')
  },
  beforeDestroy() {
    document.documentElement.classList.remove('p2-signing')
    clearTimeout(this.later)
  },
  methods: {
    look({ type }) {
      const inside = () => !!document.activeElement?.matches('.p2-power-on .p2-field')
      clearTimeout(this.later)
      if (type === 'focusin' && inside()) this.typing = true
      else this.later = setTimeout(() => (this.typing = inside()), LATER)
    }
  }
}
</script>
