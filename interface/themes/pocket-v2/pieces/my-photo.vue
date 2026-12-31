<template>
  <div class="p2-photo">
    <px-cover :src="facts.photo" none="user" />
    <px-word :word="facts.saving ? 'Saving...' : facts.photo ? 'Change' : 'Add a photo'" :all="['Add a photo', 'Change', 'Saving...']" :disabled="facts.saving" @click="facts.photo ? (open = true) : act.pick()" />
    <small>{{ facts.everyone ? 'Everybody sees it' : 'Only you see it' }}</small>
    <px-window own :open="open" title="My photo" @close="open = false">
      <px-pick :options="[{ id: 'pick', name: 'Pick a picture', icon: 'image' }, { id: 'remove', name: $strings.ButtonRemove, icon: 'trash' }]" @pick="change" />
    </px-window>
  </div>
</template>

<script>
import { ask } from '@/interface/kit'
import PxCover from '../ui/Cover.vue'
import PxPick from '../ui/Pick.vue'
import PxWindow from '../ui/Window.vue'
import PxWord from '../ui/Word.vue'

export default {
  components: { PxCover, PxPick, PxWindow, PxWord },
  props: ['facts', 'act', 'options'],
  data: () => ({ open: false }),
  methods: {
    async change(what) {
      this.open = false
      if (what === 'pick') this.act.pick()
      else if (await ask({ title: 'Remove your photo?', yes: this.$strings.ButtonRemove })) this.act.remove()
    }
  }
}
</script>
