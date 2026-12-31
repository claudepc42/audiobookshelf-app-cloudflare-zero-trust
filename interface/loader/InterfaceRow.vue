<template>
  <div id="interface-row" class="py-3 flex items-center">
    <p class="pr-4 w-36">{{ $strings.LabelInterface }}</p>
    <div @click.stop="open = true">
      <ui-text-input :value="current.text" readonly append-icon="expand_more" style="max-width: 200px" />
    </div>
    <modals-dialog v-model="open" :items="items" :selected="current.value" @action="pick" />
  </div>
</template>

<script>
import { activeId, themeList, use } from './themes'

// The row in Settings that picks the interface
export default {
  data() {
    return { open: false }
  },
  computed: {
    items() {
      return themeList().map(({ id, name }) => ({ text: name, value: id }))
    },
    current() {
      return this.items.find((item) => item.value === activeId())
    }
  },
  methods: {
    async pick(id) {
      await this.$hapticsImpact()
      this.open = false
      await use(id)
    }
  }
}
</script>
