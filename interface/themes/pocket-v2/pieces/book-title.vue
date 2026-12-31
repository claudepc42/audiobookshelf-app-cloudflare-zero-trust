<template>
  <div class="p2-title">
    <h1>{{ facts.title }}</h1>
    <p v-if="facts.subtitle">{{ facts.subtitle }}</p>
    <p v-if="facts.explicit || facts.abridged" class="p2-tags"><span v-if="facts.explicit">{{ $strings.LabelExplicit }}</span><span v-if="facts.abridged">Abridged</span></p>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
