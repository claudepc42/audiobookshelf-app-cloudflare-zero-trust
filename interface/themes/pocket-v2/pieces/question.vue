<template>
  <!-- Every question of the app, and the theme's own. The arrow points at the button that does it -->
  <px-window :open="facts.open" at="bottom" :closes="false" front @close="act.close()">
    <template #top>
      <p v-if="facts.title" class="p2-ask-title">{{ facts.title }}</p>
      <p v-if="facts.text" class="p2-ask">{{ facts.text }}</p>
      <input v-if="facts.kind === 'prompt'" class="p2-field" type="text" :value="facts.typed" :placeholder="facts.hint" aria-label="Your answer" @input="act.type($event.target.value)" />
    </template>
    <div class="p2-words p2-answers">
      <px-word main :word="facts.yes || 'Ok'" @click="act.yes()" />
      <px-word v-if="facts.kind !== 'alert'" :word="facts.no || 'Cancel'" @click="act.no()" />
    </div>
  </px-window>
</template>

<script>
import PxWindow from '../ui/Window.vue'
import PxWord from '../ui/Word.vue'

export default { components: { PxWindow, PxWord }, props: ['facts', 'act', 'options'] }
</script>
