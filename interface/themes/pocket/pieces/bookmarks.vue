<template>
  <px-window :open="facts.open" title="Bookmarks" @close="act.close()">
    <template #top>
      <div v-if="facts.writing" class="pk-win-top">
        <input class="pk-field" type="text" :value="facts.draft" :placeholder="facts.hint" aria-label="Name" @input="act.type($event.target.value)" />
        <div class="pk-row-of"><button type="button" class="pk-cmd on" @click="act.save()">Save</button><button type="button" class="pk-cmd" @click="act.stop()">Don't save</button></div>
      </div>
      <div v-else-if="facts.canAdd" class="pk-row-of pk-win-top"><button type="button" class="pk-cmd on" @click="act.add()">New one at {{ clock(facts.position / facts.speed) }}</button></div>
    </template>
    <ul class="pk-picks">
      <li v-for="mark in facts.bookmarks" :key="mark.id" :data-entry="mark.id" class="pk-line">
        <button type="button" class="pk-pick" :class="{ on: mark.here }" @click="act.go(mark.id)"><span class="pk-pick-name">{{ mark.title }}</span><small>{{ clock(mark.time / facts.speed) }}</small></button>
        <button type="button" class="pk-ib" aria-label="Rename" @click="act.rename(mark.id)"><px-icon n="pencil" :s="20" /></button>
        <button type="button" class="pk-ib" aria-label="Remove" @click="act.remove(mark.id)"><px-icon n="trash" :s="20" /></button>
      </li>
    </ul>
    <p v-if="!facts.bookmarks.length && !facts.writing" class="pk-note">None yet</p>
  </px-window>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'
import { clock } from '../words'

export default { components: { PxIcon, PxWindow }, props: ['facts', 'act', 'options'], methods: { clock } }
</script>
