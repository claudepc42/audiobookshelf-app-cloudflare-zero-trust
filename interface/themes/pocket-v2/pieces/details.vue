<template>
  <px-window :open="facts.open" :title="$strings.HeaderDetails" @close="act.close()">
    <dl class="p2-table p2-table-win">
      <dt>{{ $strings.LabelTitle }}</dt>
      <dd>{{ facts.title }}</dd>
      <template v-if="facts.size"><dt>{{ $strings.LabelSize }}</dt><dd>{{ size(facts.size) }}</dd></template>
      <dt>ID</dt>
      <dd class="p2-small-print">{{ facts.id }}</dd>
    </dl>
  </px-window>
</template>

<script>
import PxWindow from '../ui/Window.vue'
import { size } from '../words'

export default { components: { PxWindow }, props: ['facts', 'act', 'options'], methods: { size } }
</script>
