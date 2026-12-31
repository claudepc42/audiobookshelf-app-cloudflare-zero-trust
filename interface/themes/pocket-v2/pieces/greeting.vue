<template>
  <p class="p2-greeting">Good {{ facts.partOfDay }}{{ facts.name ? `, ${facts.name}` : '' }}!</p>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
