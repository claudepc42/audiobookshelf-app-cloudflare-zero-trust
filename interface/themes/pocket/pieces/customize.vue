<template>
  <div class="pk-page pk-setup">
    <template v-for="group in groups">
      <h2 :key="group.id" class="pk-h">{{ group.name }}</h2>
      <p v-if="group.id === 'server' && facts.server !== 'present'" :key="`${group.id} note`" class="pk-note">{{ facts.server === 'absent' ? 'Your server does not have NanoHive' : 'Looking for NanoHive on your server...' }}</p>
      <ul :key="`${group.id} list`" class="pk-options">
        <li v-for="one in group.settings" :key="one.id" :data-entry="one.id" :class="{ locked: one.locked }">
          <button v-if="one.kind === 'switch'" type="button" role="switch" :aria-checked="String(one.on)" :disabled="one.locked" @click="act.toggle(one.id)"><span>{{ one.name }}<small v-if="one.help || one.locked">{{ one.locked ? 'Your admin switched it off' : one.help }}</small></span><b>{{ one.on ? 'ON' : 'OFF' }}</b></button>
          <label v-else><span>{{ one.name }}<small v-if="one.help">{{ one.help }}</small></span>
            <select v-if="one.kind === 'choice'" class="pk-field" :value="one.value" :aria-label="one.name" @change="act.set(one.id, $event.target.value)"><option v-for="(choice, i) in one.choices" :key="choice" :value="choice">{{ one.choiceNames[i] || choice }}</option></select>
            <input v-else class="pk-field" type="number" :min="one.from" :max="one.to" :value="one.value" :aria-label="one.name" @change="act.set(one.id, $event.target.value)" />
          </label>
        </li>
      </ul>
    </template>
    <h2 class="pk-h">Order of the shelves</h2>
    <ul class="pk-options">
      <li v-for="shelf in facts.shelves" :key="shelf.id" :data-entry="shelf.id" class="pk-line"><span>{{ shelf.name }}</span><button type="button" class="pk-ib" :disabled="shelf.first" :aria-label="`${shelf.name}: up`" @click="act.shelfUp(shelf.id)"><px-icon n="chevron-up" /></button><button type="button" class="pk-ib" :disabled="shelf.last" :aria-label="`${shelf.name}: down`" @click="act.shelfDown(shelf.id)"><px-icon n="chevron-down" /></button></li>
    </ul>
    <button v-if="facts.ownOrder" type="button" class="pk-more" @click="act.resetOrder()">Usual order</button>
    <h2 class="pk-h">Ratings in</h2>
    <ul class="pk-options"><li v-for="one in facts.libraries" :key="one.id" :data-entry="one.id"><button type="button" role="switch" :aria-checked="String(one.ratings)" @click="act.toggleRatings(one.id)"><span>{{ one.name }}</span><b>{{ one.ratings ? 'ON' : 'OFF' }}</b></button></li></ul>
    <h2 class="pk-h">Look books up on</h2>
    <ul class="pk-options"><li v-for="one in facts.sites" :key="one.id" :data-entry="one.id"><button type="button" role="switch" :aria-checked="String(one.on)" @click="act.toggleSite(one.id)"><span>{{ one.name }}</span><b>{{ one.on ? 'ON' : 'OFF' }}</b></button></li></ul>
    <button v-if="facts.ownSites" type="button" class="pk-more" @click="act.resetSites()">Usual sites</button>
    <h2 class="pk-h">Logo</h2>
    <div class="pk-win-top">
      <input class="pk-field" type="url" :value="facts.logo" placeholder="Address of a picture" aria-label="Address of your logo" @change="act.setLogo($event.target.value)" />
      <div class="pk-row-of"><button v-if="facts.canPickLogo && !facts.savingLogo" type="button" class="pk-cmd" @click="act.pickLogo()">Pick a picture</button><span v-if="facts.savingLogo">Saving...</span></div>
    </div>
    <template v-if="facts.forEveryone">
      <h2 class="pk-h">For everyone</h2>
      <div class="pk-cmds pk-cmds-list"><theme-part name="reports" /></div>
      <div class="pk-win-top">
        <p>What new people start with</p>
        <div class="pk-row-of"><template v-if="!facts.savingDefaults"><button type="button" class="pk-cmd on" @click="act.saveDefaults()">Use mine</button><button type="button" class="pk-cmd" @click="act.clearDefaults()">Forget it</button></template><span v-else>Saving...</span><span v-if="facts.defaults">{{ facts.defaults }}</span></div>
      </div>
      <ul class="pk-options"><li v-for="one in facts.locks" :key="one.id" :data-entry="one.id"><button type="button" role="switch" :aria-checked="String(one.on)" @click="act.toggleLock(one.id)"><span>{{ one.name }}<small>Off for everyone</small></span><b>{{ one.on ? 'YES' : 'NO' }}</b></button></li></ul>
    </template>
  </div>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

const GROUPS = [['server', 'NanoHive server'], ['home', 'Home'], ['hide-shelves', 'Shelves'], ['listening', 'Listening'], ['ratings', 'Ratings'], ['hide-tabs', 'Tabs'], ['logo', 'Top bar']]

export default {
  components: { PxIcon },
  props: ['facts', 'act', 'options'],
  computed: {
    groups() {
      const known = GROUPS.map(([id]) => id)
      const all = [...GROUPS, ...[...new Set(this.facts.settings.map(({ group }) => group))].filter((id) => !known.includes(id)).map((id) => [id, id])]
      return all.map(([id, name]) => ({ id, name, settings: this.facts.settings.filter(({ group }) => group === id) })).filter(({ id, settings }) => settings.length || (id === 'server' && this.facts.server !== 'present'))
    }
  }
}
</script>
