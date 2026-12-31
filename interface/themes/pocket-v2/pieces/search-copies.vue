<template>
  <span class="p2-copies"><small>{{ facts.library }}</small><button v-for="copy in facts.copies" :key="copy.id" type="button" class="p2-link" :data-entry="copy.id" @click="act.open(copy.id)">{{ copy.library }}</button></span>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
