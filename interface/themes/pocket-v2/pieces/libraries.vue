<template>
  <px-window :open="facts.open" :title="$strings.HeaderLibraries" @close="act.close()"><px-pick :options="libraries" @pick="act.pick($event)" /></px-window>
</template>

<script>
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'

// The symbols the server has for libraries, and what comes closest to them here
const LIKE = { audiobookshelf: 'headphone', headphones: 'headphone', 'books-1': 'book-open', 'books-2': 'book-open', 'book-1': 'book-open', 'microphone-1': 'mic', 'microphone-3': 'mic', podcast: 'mic', radio: 'radio', rss: 'rss', music: 'music', database: 'server', 'file-picture': 'image', power: 'power', star: 'star', heart: 'star', rocket: 'star' }

export default {
  components: { PxPick, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    libraries() {
      return this.facts.libraries.map(({ podcasts, icon, ...library }) => ({ ...library, icon: podcasts ? 'mic' : LIKE[icon] || 'headphone' }))
    }
  }
}
</script>
