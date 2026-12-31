<template>
  <div v-if="facts.sites.length" class="pk-tools pk-lookup">
    <span>Look it up</span>
    <button v-for="site in facts.sites" :key="site.id" type="button" class="pk-cmd" :data-entry="site.id" @click="act.open(site.id)">{{ site.name }}</button>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
