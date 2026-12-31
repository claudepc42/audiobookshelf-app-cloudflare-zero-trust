<template>
  <!-- One more line of the table -->
  <dl v-if="facts.sites.length" class="p2-table">
    <dt>Look it up</dt>
    <dd class="p2-lookup"><button v-for="site in facts.sites" :key="site.id" type="button" class="p2-link" :data-entry="site.id" @click="act.open(site.id)">{{ site.name }}</button></dd>
  </dl>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
