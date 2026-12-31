<template>
  <div class="w-full bg-bg relative" style="height: 56px">
    <div id="bookshelf-navbar" class="absolute z-10 top-0 left-0 w-full h-full flex bg-secondary">
      <nuxt-link v-for="tab in facts.tabs" :key="tab.path" :to="tab.path" class="h-full flex-grow flex items-center justify-center" :class="tab.here ? 'bg-primary' : 'text-fg-muted'">
        <span class="material-symbols text-xl">{{ icons[tab.id] }}</span>
        <span class="nh-nav-label">{{ tab.name }}</span>
      </nuxt-link>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true }
  },
  created() {
    // NH source: enhancements.js RAIL_ICONS (lines 2024-2032), NOT ABS's native SideRail.vue — NH overrides the
    // stock icons. playlists/latest/add-podcast have no entry there, left as our own reasonable choices.
    this.icons = {
      home: 'home',
      library: 'menu_book',
      series: 'layers',
      collections: 'collections_bookmark',
      authors: 'groups',
      narrators: 'mic',
      playlists: 'queue_music',
      latest: 'schedule',
      'add-podcast': 'podcasts'
    }
  }
}
</script>
