<template>
  <nav class="pk-tabs">
    <button v-for="tab in facts.tabs" :key="tab.id" type="button" class="pk-tab" :class="{ on: tab.here }" :aria-current="tab.here ? 'page' : null" :aria-label="tab.name" @click="act.go(tab.id)"><px-icon :n="icon(tab.id)" /><span v-if="tab.here">{{ tab.name }}</span></button>
  </nav>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

const ICONS = { home: 'home', library: 'library', series: 'archive', collections: 'bookmark', authors: 'users', narrators: 'mic', playlists: 'music', latest: 'rss', 'add-podcast': 'plus' }

export default {
  components: { PxIcon },
  props: ['facts', 'act', 'options'],
  methods: { icon: (id) => ICONS[id] || 'list-box' }
}
</script>
