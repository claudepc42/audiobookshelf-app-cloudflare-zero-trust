<template>
  <section v-if="facts.text">
    <h2 class="pk-h">Story</h2>
    <button type="button" class="pk-story" :class="{ 'pk-story-all': all }" :aria-expanded="String(all)" @click="all = !all">{{ facts.text }}</button>
  </section>
</template>

<script>
export default { props: ['facts', 'act', 'options'], data: () => ({ all: false }) }
</script>
