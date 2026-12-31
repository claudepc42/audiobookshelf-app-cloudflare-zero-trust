<template>
  <px-window :open="facts.open" at="bottom" :closes="false" front @close="act.close()">
    <template #top>
      <p v-if="facts.title" class="pk-ask-title">{{ facts.title }}</p>
      <p class="pk-ask">{{ facts.text }}</p>
      <input v-if="facts.kind === 'prompt'" class="pk-field" type="text" :value="facts.typed" :placeholder="facts.hint" aria-label="Your answer" @input="act.type($event.target.value)" />
    </template>
    <div class="pk-row-of pk-answers">
      <button type="button" class="pk-cmd on" @click="act.yes()">{{ facts.yes || 'Yes' }}</button>
      <button v-if="facts.kind !== 'alert'" type="button" class="pk-cmd" @click="act.no()">{{ facts.no || 'No' }}</button>
    </div>
  </px-window>
</template>

<script>
import PxWindow from '../ui/Window.vue'

export default { components: { PxWindow }, props: ['facts', 'act', 'options'] }
</script>
