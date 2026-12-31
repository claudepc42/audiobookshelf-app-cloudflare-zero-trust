<template>
  <section v-if="facts.text">
    <h2 class="p2-h">Story</h2>
    <button type="button" class="p2-story" :class="{ 'p2-story-all': all }" :aria-expanded="String(all)" @click="all = !all">{{ facts.paragraphs || facts.text }}</button>
  </section>
</template>

<script>
export default { props: ['facts', 'act', 'options'], data: () => ({ all: false }) }
</script>
