<template>
  <px-window :open="facts.open" title="Bookmarks" @close="act.close()">
    <template #top>
      <form v-if="facts.writing" class="p2-win-top" @submit.prevent="act.save()">
        <input class="p2-field" type="text" :value="facts.draft" :placeholder="facts.hint" :aria-label="$strings.LabelName" @input="act.type($event.target.value)" />
        <div class="p2-btns p2-btns-form"><px-button :word="$strings.ButtonSave" @click="act.save()" /><px-button line word="Don’t save" @click="act.stop()" /></div>
      </form>
      <div v-else-if="facts.canAdd" class="p2-btns p2-btns-mark"><px-button :word="`New one at ${clock(facts.position / facts.speed)}`" @click="act.add()" /></div>
    </template>
    <ul class="p2-picks">
      <li v-for="mark in facts.bookmarks" :key="mark.id" :data-entry="mark.id" class="p2-line">
        <button type="button" class="p2-pick" :class="{ on: mark.here }" @click="act.go(mark.id)"><span class="p2-pick-name">{{ mark.title }}</span><small>{{ clock(mark.time / facts.speed) }}</small></button>
        <button type="button" class="p2-ib" aria-label="Rename" @click="act.rename(mark.id)"><px-icon n="pencil" :s="20" /></button>
        <button type="button" class="p2-ib" :aria-label="$strings.ButtonRemove" @click="act.remove(mark.id)"><px-icon n="trash" :s="20" /></button>
      </li>
    </ul>
    <p v-if="!facts.bookmarks.length && !facts.writing" class="p2-note">None yet</p>
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'
import { clock } from '../words'

export default { components: { PxButton, PxIcon, PxWindow }, props: ['facts', 'act', 'options'], methods: { clock } }
</script>
