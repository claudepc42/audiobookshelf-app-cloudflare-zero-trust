<template>
  <div class="pk-home">
    <p v-if="facts.refreshing" class="pk-tick" aria-label="Refreshing"><i /></p>
    <div v-if="!facts.signedIn" class="pk-start">
      <p>No server yet</p>
      <button type="button" class="pk-cmd on" @click="act.connect()">Connect</button>
    </div>
    <theme-part name="in-progress" />
    <theme-part name="recent-series" />
    <theme-part name="rate-finished" />
    <theme-part name="shelves" />
    <p v-if="facts.loading" class="pk-note pk-note-big">Loading...</p>
    <p v-else-if="facts.empty && facts.signedIn" class="pk-note pk-note-big">Nothing here yet</p>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
