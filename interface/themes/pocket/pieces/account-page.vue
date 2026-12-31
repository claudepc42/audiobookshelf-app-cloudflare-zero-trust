<template>
  <div class="pk-page">
    <div class="pk-box pk-id-card">
      <theme-part name="my-photo" />
      <dl>
        <dt>Name</dt>
        <dd>{{ facts.name }}</dd>
        <dt>Class</dt>
        <dd>{{ facts.admin ? 'Admin' : 'Listener' }}</dd>
        <dt>Server</dt>
        <dd>{{ facts.server }}</dd>
        <dt>Version</dt>
        <dd>{{ facts.version }}</dd>
      </dl>
    </div>
    <div class="pk-cmds pk-cmds-list">
      <button type="button" class="pk-cmd on" @click="act.switchServer()">Switch server or user</button>
    </div>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
