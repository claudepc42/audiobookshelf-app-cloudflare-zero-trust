<template>
  <!-- Pick your player: portraits side by side -->
  <div class="p2-list">
    <ui-near-rows v-slot="{ item: author }" :items="facts.entries" uneven tag="ul" class="p2-faces">
      <li :key="author.id" :data-entry="author.id">
        <button type="button" @click="act.open(author.id)"><px-cover :src="author.photo" none="user" /><b>{{ author.name }}</b><em>x{{ author.books }}</em></button>
      </li>
    </ui-near-rows>
    <px-end :loading="facts.loading" :none="facts.entries.length ? '' : facts.offline ? 'No connection' : 'No authors yet'" />
  </div>
</template>

<script>
import PxCover from '../ui/Cover.vue'
import PxEnd from '../ui/End.vue'

export default { components: { PxCover, PxEnd }, props: ['facts', 'act', 'options'] }
</script>
