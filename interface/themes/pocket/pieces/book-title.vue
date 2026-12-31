<template>
  <div class="pk-title">
    <h1>{{ facts.title }}</h1>
    <p v-if="facts.subtitle">{{ facts.subtitle }}</p>
    <p v-if="facts.explicit || facts.abridged" class="pk-tags"><span v-if="facts.explicit">Explicit</span><span v-if="facts.abridged">Abridged</span></p>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
