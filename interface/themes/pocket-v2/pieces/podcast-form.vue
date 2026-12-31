<template>
  <form class="p2-station" @submit.prevent="act.create()">
    <div class="p2-sheet">
      <div class="p2-sheet-cover"><px-cover :src="facts.picture" none="radio" big /></div>
      <div>
        <label class="p2-asks">{{ $strings.LabelTitle }}<textarea class="p2-field" rows="2" :value="facts.title" :aria-label="$strings.LabelTitle" @input="act.typeTitle($event.target.value)" /></label>
        <label class="p2-asks">{{ $strings.LabelAuthor }}<input class="p2-field" type="text" :value="facts.author" :aria-label="$strings.LabelAuthor" @input="act.typeAuthor($event.target.value)" /></label>
      </div>
    </div>
    <label class="p2-asks">{{ $strings.LabelDescription }}<textarea class="p2-field" rows="4" :value="facts.text" :aria-label="$strings.LabelDescription" @input="act.typeText($event.target.value)" /></label>
    <p class="p2-asks">{{ $strings.LabelGenres }}</p>
    <ul class="p2-labels">
      <li v-for="one in facts.genres" :key="one.id" :data-entry="one.id">{{ one.name }}<button type="button" :aria-label="`Take off ${one.name}`" @click="act.removeGenre(one.id)"><px-icon n="close" :s="18" /></button></li>
      <li><input v-model="genre" class="p2-field" type="text" placeholder="Another one" aria-label="Another genre" @keydown.enter.prevent="add" /><button type="button" aria-label="Add the genre" @click="add"><px-icon n="plus" :s="20" /></button></li>
    </ul>
    <p class="p2-asks">{{ $strings.LabelFolder }}</p>
    <px-pick :options="facts.folders" @pick="act.pickFolder($event)" />
    <p class="p2-note">{{ facts.path }}</p>
    <ul class="p2-sets"><px-option :one="{ id: 'auto', kind: 'switch', name: $strings.LabelAutoDownloadEpisodes, on: facts.autoDownload }" @toggle="act.toggleAutoDownload()" /></ul>
    <p class="p2-note p2-small-print">{{ facts.feed }}</p>
    <div class="p2-btns p2-btns-form"><px-button wide :word="facts.busy ? 'One moment...' : $strings.ButtonSubmit" :disabled="facts.busy" @click="act.create()" /></div>
  </form>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxOption from '../ui/Option.vue'
import PxPick from '../ui/Pick.vue'

export default {
  components: { PxButton, PxCover, PxIcon, PxOption, PxPick },
  props: ['facts', 'act', 'options'],
  data: () => ({ genre: '' }),
  methods: {
    add() {
      if (this.genre.trim()) this.act.addGenre(this.genre.trim())
      this.genre = ''
    }
  }
}
</script>
