<template>
  <div class="pk-photo">
    <px-cover :src="facts.photo" none="user" />
    <p v-if="facts.saving">Saving...</p>
    <template v-else>
      <button type="button" class="pk-cmd" @click="act.pick()">{{ facts.photo ? 'Change' : 'Add a photo' }}</button>
      <button v-if="facts.photo" type="button" class="pk-cmd" @click="act.remove()">Remove</button>
      <small>{{ facts.everyone ? 'Everybody sees it' : 'Only you see it' }}</small>
    </template>
  </div>
</template>

<script>
import PxCover from '../ui/Cover.vue'

export default { components: { PxCover }, props: ['facts', 'act', 'options'] }
</script>
