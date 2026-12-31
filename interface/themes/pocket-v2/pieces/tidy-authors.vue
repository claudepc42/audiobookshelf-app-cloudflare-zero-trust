<template>
  <!-- Authors without a book are ghosts -->
  <px-window :open="facts.open" :title="$strings.HeaderTidyAuthors" @close="act.close()">
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <template v-else-if="facts.authors.length">
      <p class="p2-ask">{{ facts.gone === null ? 'These authors have no book left.' : 'These could not be removed:' }}</p>
      <ul class="p2-ghosts" :class="{ away: facts.removing }"><li v-for="one in facts.authors" :key="one.id"><px-sprite :rows="GHOST" :u="2" />{{ one.name }}</li></ul>
    </template>
    <p v-else class="p2-note p2-note-big">{{ $strings.MessageNoAuthorlessAuthors }}</p>
    <template v-if="facts.authors.length && !facts.loading" #foot><div class="p2-win-foot"><div class="p2-btns"><px-button wide :word="facts.removing ? $strings.LabelRemovingEllipsis : `${$strings.ButtonRemove} (${facts.authors.length})`" :disabled="facts.removing" @click="remove" /></div></div></template>
  </px-window>
</template>

<script>
import { ask } from '@/interface/kit'
import PxButton from '../ui/Button.vue'
import PxSprite from '../ui/Sprite.vue'
import PxWindow from '../ui/Window.vue'
import { count } from '../words'
import { FIGURES } from '../world/who'

export default {
  components: { PxButton, PxSprite, PxWindow },
  props: ['facts', 'act', 'options'],
  data: () => ({ GHOST: FIGURES.find(({ name }) => name === 'Ghost').icon }),
  methods: {
    async remove() {
      if (await ask({ title: `Remove ${count(this.facts.authors.length, 'author')}?`, text: 'The server can’t undo this.', yes: this.$strings.ButtonRemove })) this.act.removeAll()
    }
  }
}
</script>
