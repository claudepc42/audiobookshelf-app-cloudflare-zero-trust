<template>
  <span class="pk-copies"><small>{{ facts.library }}</small><button v-for="copy in facts.copies" :key="copy.id" type="button" class="pk-cmd" :data-entry="copy.id" @click="act.open(copy.id)">{{ copy.library }}</button></span>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
