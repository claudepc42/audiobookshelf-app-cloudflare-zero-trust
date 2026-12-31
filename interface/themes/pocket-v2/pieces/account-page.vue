<template>
  <div class="p2-page">
    <div class="p2-box p2-id-card">
      <theme-part name="my-photo" />
      <dl>
        <dt>{{ $strings.LabelName }}</dt>
        <dd>{{ facts.name }}</dd>
        <dt>Class</dt>
        <dd>{{ facts.admin ? 'Admin' : 'Listener' }}</dd>
        <dt>{{ $strings.LabelConnectionServer }}</dt>
        <dd>{{ facts.server }}</dd>
        <dt>Version</dt>
        <dd>{{ facts.version }}</dd>
      </dl>
    </div>
    <ul class="p2-goto">
      <li><button type="button" @click="act.switchServer()"><px-icon n="server" /><span>Switch server or user</span><px-icon n="chevron-right" :s="26" /></button></li>
    </ul>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
