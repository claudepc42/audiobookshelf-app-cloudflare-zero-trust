<template>
  <!-- Pick your player: portraits side by side -->
  <div class="p2-list">
    <ul class="p2-faces">
      <li v-for="author in facts.entries" :key="author.id" :data-entry="author.id">
        <button type="button" @click="act.open(author.id)"><px-cover :src="author.photo" none="user" /><b>{{ author.name }}</b><em>x{{ author.books }}</em></button>
      </li>
    </ul>
    <px-end :loading="facts.loading" :none="facts.entries.length ? '' : facts.offline ? 'No connection' : 'No authors yet'" />
  </div>
</template>

<script>
import PxCover from '../ui/Cover.vue'
import PxEnd from '../ui/End.vue'

export default { components: { PxCover, PxEnd }, props: ['facts', 'act', 'options'] }
</script>
