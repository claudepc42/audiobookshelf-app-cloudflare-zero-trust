<template>
  <px-window :open="facts.open" at="right" title="Menu" @close="act.close()">
    <template #top>
      <p v-if="facts.name" class="pk-who"><px-icon n="user" />{{ facts.name }}</p>
    </template>
    <ul class="pk-picks">
      <li v-for="entry in facts.entries" :key="entry.id">
        <button type="button" class="pk-pick" :class="{ on: entry.here }" @click="act.go(entry.id)"><span class="pk-pick-name">{{ entry.name }}</span></button>
      </li>
      <li v-if="facts.name"><button type="button" class="pk-pick" @click="act.disconnect()"><span class="pk-pick-name">Disconnect</span></button></li>
    </ul>
    <template #foot>
      <footer class="pk-win-foot">
        <!-- The words open the list of themes, the switch turns all of them off and on again -->
        <div class="pk-switch">
          <button type="button" class="pk-link" @click="act.openThemes()">{{ $strings.LabelCustomThemes }}</button>
          <button type="button" class="pk-switch-on" role="switch" :aria-checked="String(facts.customThemes)" :aria-label="$strings.LabelCustomThemes" @click="act.toggleThemes()">{{ facts.customThemes ? 'ON' : 'OFF' }}</button>
        </div>
        <p v-if="facts.connection">{{ through }}{{ facts.connection.connected ? '' : ', not connected' }}</p>
        <p>v{{ facts.version }} {{ facts.ourVersion }}</p>
      </footer>
    </template>
  </px-window>
</template>

<script>
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxIcon, PxWindow },
  props: ['facts', 'act', 'options'],
  computed: {
    through() {
      const { through, hasLan, overLan } = this.facts.connection
      const way = { cloudflare: 'Through Cloudflare', headers: 'With your own headers', server: 'Straight to your server' }[through]
      return hasLan && overLan ? 'At home, straight to your server' : way
    }
  }
}
</script>
