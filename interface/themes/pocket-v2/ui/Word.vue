<template>
  <!-- A word with corners around it. Only on some pages: chapter 6 of POCKET_V2.md says where. `main`: the one the arrow points at,
       and the one A on the case would press. `after`: its symbol stands behind the word. `to`: it only leads somewhere -->
  <component :is="to ? 'nuxt-link' : 'button'" :to="to || null" :type="to ? null : 'button'" class="p2-word" :class="{ 'p2-word-main': main, 'p2-word-after': after }" @click="$emit('click', $event)">
    <!-- A symbol belongs to its word: when the word is a shorter one, both of them stand in the middle together -->
    <span v-if="icon && all.length" class="p2-fits p2-fits-both"><span><px-icon :n="icon" :s="20" />{{ word }}</span><i v-for="other in all.filter((one) => one !== word)" :key="other" aria-hidden="true"><px-icon :n="icon" :s="20" />{{ other }}</i></span>
    <template v-else><px-icon v-if="icon" :n="icon" :s="20" /><px-says :word="word" :all="all" /></template>
  </component>
</template>

<script>
import PxIcon from './Icon.vue'
import PxSays from './Says.vue'

export default {
  name: 'PxWord',
  components: { PxIcon, PxSays },
  props: { word: { type: String, default: '' }, all: { type: Array, default: () => [] }, icon: { type: String, default: '' }, to: { type: String, default: '' }, main: Boolean, after: Boolean }
}
</script>
