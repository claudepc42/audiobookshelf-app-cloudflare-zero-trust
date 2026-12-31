<template>
  <px-window :open="facts.open" at="full" title="New episodes" @close="act.close()">
    <ul class="p2-picks">
      <li v-for="one in shown" :key="one.id" :data-entry="one.id">
        <button type="button" role="checkbox" class="p2-pick p2-pick-check" :class="{ on: one.chosen }" :aria-checked="String(one.chosen || one.there)" :disabled="one.there" @click="act.toggle(one.id)">
          <px-icon :n="one.there ? 'check' : one.chosen ? 'checkbox-on' : 'checkbox'" />
          <span class="p2-pick-name">{{ one.number ? `${one.number}. ` : '' }}{{ one.title }}</span>
          <em>{{ [day(one.published), one.there && 'on the server already', one.text].filter(Boolean).join(', ') }}</em>
        </button>
      </li>
    </ul>
    <p v-if="!facts.entries.length" class="p2-note">The feed is empty</p>
    <px-more v-if="shown.length < facts.entries.length" word="More" @click="many += MORE" />
    <template #foot><div class="p2-win-foot"><div class="p2-btns"><px-button wide :word="facts.chosen ? `Add ${facts.chosen} Episode(s) to Server` : 'No Episodes Selected'" :disabled="!facts.chosen" @click="act.add()" /></div></div></template>
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxMore from '../ui/More.vue'
import PxWindow from '../ui/Window.vue'
import { day } from '../words'

// Some feeds have more than a thousand
const MORE = 80

export default {
  components: { PxButton, PxIcon, PxMore, PxWindow },
  props: ['facts', 'act', 'options'],
  data: () => ({ MORE, many: MORE }),
  computed: {
    shown() {
      return this.facts.entries.slice(0, this.many)
    }
  },
  methods: { day }
}
</script>
