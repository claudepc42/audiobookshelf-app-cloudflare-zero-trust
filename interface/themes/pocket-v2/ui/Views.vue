<template>
  <!-- What can be the picture on top of the big player, all of it to see at once -->
  <px-window own :open="open" title="Picture on top" @close="$emit('close')">
    <ul v-if="open" class="p2-views">
      <li v-for="one in views" :key="one.id">
        <button type="button" :class="{ on: one.id === own.picture }" :aria-pressed="String(one.id === own.picture)" @click="pick(one.id)">
          <px-pixels v-if="one.id === 'cover'" class="p2-view p2-view-cover" :cover="cover" />
          <px-view v-else :lands="one.lands" :figure="company.active" :level="company.level" />
          <b>{{ one.name }}</b>
        </button>
      </li>
    </ul>
  </px-window>
</template>

<script>
import { company } from './company'
import { own, showOnTop } from './own'
import PxPixels from './Pixels.vue'
import PxView from './View.vue'
import { VIEWS } from './views'
import PxWindow from './Window.vue'

export default {
  name: 'PxViews',
  components: { PxPixels, PxView, PxWindow },
  // cover: what "This book's cover" shows
  props: { open: Boolean, cover: { type: String, default: '' } },
  data: () => ({ views: VIEWS, company, own }),
  methods: {
    pick(id) {
      showOnTop(id)
      this.$emit('close')
    }
  }
}
</script>
