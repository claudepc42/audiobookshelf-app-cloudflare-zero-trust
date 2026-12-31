<template>
  <px-window :open="facts.open" :title="$strings[facts.naming ? 'HeaderNewPlaylist' : 'LabelAddToPlaylist']" @close="act.close()">
    <form v-if="facts.naming" class="p2-ask-for" @submit.prevent="act.save()">
      <input class="p2-field" type="text" :value="facts.draft" :placeholder="$strings.LabelName" :aria-label="$strings.LabelName" @input="act.type($event.target.value)" />
      <div class="p2-btns p2-btns-form"><px-button type="submit" small :word="facts.busy ? 'Saving...' : 'Save'" :all="['Saving...', 'Save']" :disabled="facts.busy" /><px-button small line word="Don't save" @click="act.stop()" /></div>
    </form>
    <template v-else>
      <p v-if="facts.loading" class="p2-note">{{ $strings.MessageLoading }}</p>
      <ul v-else class="p2-bags">
        <li v-for="one in facts.playlists" :key="one.id" :data-entry="one.id" :class="{ on: one.has }">
          <button type="button" role="checkbox" :aria-checked="String(one.has)" :disabled="facts.busy" @click="act.toggle(one.id)"><px-icon :n="one.has ? 'checkbox-on' : 'checkbox'" :s="30" /><span class="p2-row-pile" :class="{ 'p2-row-one': one.covers.length < 2 }"><px-cover v-for="(cover, i) in one.covers.length ? one.covers.slice(0, 3) : ['']" :key="i" :src="cover" none="music" /></span><span><b>{{ one.name }}</b><small>{{ count(one.entries, 'entry', 'entries') }}</small></span></button>
          <button type="button" class="p2-ib" :aria-label="`Open ${one.name}`" @click="act.open(one.id)"><px-icon n="chevron-right" /></button>
        </li>
      </ul>
      <p v-if="!facts.loading && !facts.playlists.length" class="p2-note">You have none yet</p>
      <div class="p2-btns p2-btns-end-of"><px-button wide icon="plus" :word="$strings.ButtonCreateNewPlaylist" @click="act.create()" /></div>
    </template>
  </px-window>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'
import { count } from '../words'

export default { components: { PxButton, PxCover, PxIcon, PxWindow }, props: ['facts', 'act', 'options'], methods: { count } }
</script>
