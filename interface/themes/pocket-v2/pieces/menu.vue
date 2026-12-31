<template>
  <!-- own: for the app its menu is no pop-up, so the back button would leave the page -->
  <px-window own :open="facts.open" at="right" title="Menu" @close="act.close()">
    <template #top>
      <p v-if="facts.name" class="p2-who"><px-icon n="user" />{{ facts.name }}</p>
    </template>
    <ul class="p2-picks">
      <li v-for="entry in facts.entries" :key="entry.id">
        <button type="button" class="p2-pick" :class="{ on: entry.here }" @click="act.go(entry.id)"><span class="p2-pick-name">{{ entry.name }}</span><px-icon :n="icons[entry.id] || ''" :s="23" /></button>
      </li>
    </ul>
    <template #foot>
      <footer class="p2-menu-foot">
        <!-- The words open the list of themes, the switch turns all of them off and on again -->
        <div class="p2-themes">
          <button type="button" class="p2-link" @click="act.openThemes()">{{ $strings.LabelCustomThemes }}</button>
          <button type="button" class="p2-flip-hold" role="switch" :aria-checked="String(facts.customThemes)" :aria-label="$strings.LabelCustomThemes" @click="act.toggleThemes()"><px-flip :on="facts.customThemes" /></button>
        </div>
        <div class="p2-menu-server">
          <p v-if="connection && !connection.hasLan">{{ way }} {{ $strings[connection.connected ? 'LabelConnected' : 'LabelDisconnected'] }}</p>
          <p v-else-if="connection"><span :class="{ dim: !connection.connected || connection.overLan }">{{ way }}</span> <span class="dim">|</span> <span :class="{ dim: !connection.connected || !connection.overLan }">LAN</span><span v-if="!connection.connected" class="dim"> (Disconnected)</span></p>
          <div>
            <p>{{ facts.version }}<br /><small>CF-ZT {{ facts.ourVersion }}</small></p>
            <px-word v-if="facts.name" after icon="cloud-off" :word="$strings.ButtonDisconnect" @click="disconnect" />
          </div>
        </div>
      </footer>
    </template>
  </px-window>
</template>

<script>
import { ask } from '@/interface/kit'
import PxFlip from '../ui/Flip.vue'
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'
import PxWord from '../ui/Word.vue'
import { hostOf } from '../words'

export default {
  components: { PxFlip, PxIcon, PxWindow, PxWord },
  props: ['facts', 'act', 'options'],
  computed: {
    connection() {
      return this.facts.connection
    },
    // The app's own words
    way() {
      return this.$strings[{ cloudflare: 'LabelConnectionCloudflare', headers: 'LabelConnectionCustomHeaders', server: 'LabelConnectionServer' }[this.connection.through]]
    }
  },
  created() {
    this.icons = { connect: 'server', home: 'home', account: 'user', stats: 'signal', 'local-media': 'smartphone', downloads: 'download', settings: 'gear', customize: 'sliders', logs: 'file', 'web-client': 'globe', 'switch-server': 'login', 'refresh-login': 'cloud' }
  },
  methods: {
    async disconnect() {
      const word = this.$strings.ButtonDisconnect
      if (await ask({ title: `${word} from ${hostOf(this.connection?.address)}?`, yes: word })) this.act.disconnect()
    }
  }
}
</script>
