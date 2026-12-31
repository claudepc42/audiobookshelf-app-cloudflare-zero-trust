<template>
  <!-- Two sections: what belongs to this theme, and what all themes share -->
  <px-options slim :groups="mine ? [] : groups" :now="group" @go="go">
    <template #top>
      <div class="p2-names" role="group" aria-label="Whose settings">
        <button type="button" :class="{ on: mine }" :aria-pressed="String(mine)" @click="turn(true)"><b>Pocket V2</b></button><button type="button" :class="{ on: !mine }" :aria-pressed="String(!mine)" @click="turn(false)"><b>{{ $strings.HeaderAllThemes }}</b></button>
      </div>
    </template>

    <ul v-if="mine" class="p2-sets">
      <li class="p2-set p2-cases">
        <span class="p2-set-name"><i aria-hidden="true">Color of the case</i><b>Color of the case</b></span>
        <div>
          <button v-for="[color, name] in CASES" :key="color" type="button" :aria-label="name" :aria-pressed="String(color === now)" :class="{ on: color === now }" @click="paint(color)"><i :style="{ background: color }" /></button>
          <label :class="{ on: !known }"><i v-if="!known" :style="{ background: now }" /><px-icon v-else n="plus" :s="22" /><input type="color" :value="now" aria-label="Another color" @change="paint($event.target.value)" /></label>
        </div>
      </li>
      <li class="p2-set">
        <span class="p2-set-name"><i aria-hidden="true">Choose your character</i><b>Choose your character</b></span><button type="button" class="p2-goes" @click="company.open = true"><span>{{ nameOf(company.active, company.level) }}</span><px-icon n="chevron-right" :s="20" /></button>
      </li>
      <li class="p2-set">
        <span class="p2-set-name"><i aria-hidden="true">Picture on top</i><b>Picture on top</b></span><button type="button" class="p2-goes p2-goes-wide" @click="choosing = true"><span>{{ picture }}</span><px-icon n="chevron-right" :s="20" /></button>
      </li>
      <px-option :one="{ id: 'realBooks', kind: 'switch', name: 'The book’s own colors', on: own.realBooks }" @toggle="flipBooks" />
    </ul>

    <template v-else>
      <p v-if="group === 'server'" class="p2-note">{{ { present: $strings.LabelNhServerStatusFound, absent: $strings.LabelNhServerStatusNotFound }[facts.server] || $strings.LabelNhServerStatusUnknown }}</p>
      <ul v-if="group === 'everyone'" class="p2-goto"><theme-part name="reports" /></ul>
      <ul class="p2-sets">
        <px-option v-for="one in shown" :key="one.id" :one="one" @about="about = one.id" @toggle="act.toggle(one.id)" @set="act.set(one.id, $event)" />
        <px-option v-for="one in lists[group] ? lists[group].entries : []" :key="`list ${one.id}`" :one="one" @toggle="lists[group].flip(one.id)" />
      </ul>

      <template v-if="group === 'hide-shelves'">
        <h3 class="p2-sub">In this order</h3>
        <ol class="p2-order">
          <li v-for="shelf in facts.shelves" :key="shelf.id" :data-entry="shelf.id" class="p2-line"><span>{{ shelf.name }}</span><button type="button" class="p2-ib" :disabled="shelf.first" :aria-label="`${shelf.name}: up`" @click="act.shelfUp(shelf.id)"><px-icon n="chevron-up" /></button><button type="button" class="p2-ib" :disabled="shelf.last" :aria-label="`${shelf.name}: down`" @click="act.shelfDown(shelf.id)"><px-icon n="chevron-down" /></button></li>
        </ol>
        <button v-if="facts.ownOrder" type="button" class="p2-quiet" @click="act.resetOrder()"><px-icon n="undo" :s="20" />Usual order</button>
      </template>
      <button v-if="group === 'sites' && facts.ownSites" type="button" class="p2-quiet" @click="act.resetSites()"><px-icon n="undo" :s="20" />Usual sites</button>

      <div v-if="group === 'logo'" class="p2-own-logo">
        <input class="p2-field" type="url" :value="facts.logo" placeholder="Address of a picture" aria-label="Address of your logo" @change="act.setLogo($event.target.value)" />
        <p v-if="facts.savingLogo">Saving...</p>
        <px-button v-else-if="facts.canPickLogo" line small icon="image" word="Pick a picture" @click="act.pickLogo()" />
      </div>

      <div v-if="group === 'everyone'" class="p2-newcomers">
        <h3 class="p2-sub">New people start with</h3>
        <div class="p2-btns p2-btns-form"><px-button small word="My settings" :disabled="facts.savingDefaults" @click="act.saveDefaults()" /><px-button small line word="The usual ones" :disabled="facts.savingDefaults" @click="act.clearDefaults()" /></div>
        <p>{{ facts.savingDefaults ? 'Saving...' : SAID[facts.defaults] || '' }}</p>
      </div>
    </template>

    <template #says>{{ says }}</template>
    <px-views :open="choosing" :cover="last ? last.cover : ''" @close="choosing = false" />
    <!-- Only to know what your last book looks like, for the first of the pictures -->
    <theme-part name="in-progress"><template #facts="part"><px-know :part="part" @know="books = $event" /></template></theme-part>
  </px-options>
</template>

<script>
import { changeOptions } from '@/interface/kit'
import PxButton from '../ui/Button.vue'
import { CASES, caseOf } from '../ui/cases'
import { company } from '../ui/company'
import PxIcon from '../ui/Icon.vue'
import PxKnow from '../ui/Know'
import PxOption from '../ui/Option.vue'
import PxOptions from '../ui/Options.vue'
import { flipBooks, own } from '../ui/own'
import { VIEWS } from '../ui/views'
import PxViews from '../ui/Views.vue'
import { nameOf } from '../world/who'

// What needs a NanoHive server comes last. A name is a word of the app where it has one
const GROUPS = [
  { id: 'home', name: 'ButtonHome', icon: 'home', says: 'What Home shows you.' },
  { id: 'hide-shelves', name: 'Shelves', icon: 'archive', says: 'The shelves on Home: which ones, and in which order.' },
  { id: 'hide-tabs', name: 'Tabs', icon: 'grid-2x2-2', says: 'What you hide here is gone until you switch it on again.' },
  { id: 'listening', name: 'Listening', icon: 'headphone', says: 'Series, finished books and searching.' },
  { id: 'sites', name: 'Look up', icon: 'globe', says: 'Where the page of a book can look it up.' },
  { id: 'logo', name: 'Logo', icon: 'image', says: 'The picture in the top left corner.' },
  { id: 'ratings', name: 'Ratings', icon: 'star', says: 'Your stars, those of the others, and in which libraries.' },
  { id: 'server', name: 'NanoHive', icon: 'server', says: 'What needs a NanoHive server.' },
  { id: 'everyone', name: 'For everyone', icon: 'users', says: 'You are the admin: this counts for everybody on your server.' }
]
const SAID = { saved: 'Saved', cleared: 'Saved', 'not saved': 'That did not work', 'not cleared': 'That did not work' }
const flip = (one) => ({ ...one, kind: 'switch' })

export default {
  components: { PxButton, PxIcon, PxKnow, PxOption, PxOptions, PxViews },
  props: ['facts', 'act', 'options'],
  // mine: the section of this theme is shown. about: the setting you have touched last. choosing: the window with the pictures is open
  data() {
    const server = this.facts.startAt === 'server'
    return { mine: !server, group: server ? 'server' : 'home', about: null, choosing: false, books: null, company, own, CASES, SAID }
  },
  computed: {
    now() {
      return caseOf(this.options.caseColor)
    },
    known() {
      return CASES.some(([color]) => color === this.now)
    },
    picture() {
      return VIEWS.find(({ id }) => id === own.picture)?.name || VIEWS[0].name
    },
    last() {
      return this.books?.facts.books[0]
    },
    groups() {
      const { settings, sites, forEveryone } = this.facts
      const known = GROUPS.map(({ id }) => id)
      const more = [...new Set(settings.map(({ group }) => group))].filter((id) => !known.includes(id)).map((id) => ({ id, name: id, icon: 'sliders', says: '' }))
      const there = { 'hide-shelves': true, logo: true, server: true, sites: sites.length > 0, everyone: forEveryone }
      return [...GROUPS, ...more].filter(({ id }) => there[id] || settings.some(({ group }) => group === id)).map((one) => ({ ...one, name: this.$strings[one.name] || one.name }))
    },
    shown() {
      return this.facts.settings.filter(({ group }) => group === this.group)
    },
    // Switches that are not on the list of settings
    lists() {
      const { libraries, sites, locks } = this.facts
      return {
        ratings: { entries: libraries.map(({ id, name, ratings }) => flip({ id, name: `In ${name}`, on: ratings })), flip: this.act.toggleRatings },
        sites: { entries: sites.map(flip), flip: this.act.toggleSite },
        everyone: { entries: locks.map((lock) => flip({ ...lock, name: `Nobody has: ${lock.name}` })), flip: this.act.toggleLock }
      }
    },
    says() {
      if (this.mine) return 'Only for Pocket V2.'
      const one = this.shown.find(({ id }) => id === this.about)
      if (one?.locked) return 'Your admin has switched this off for everybody.'
      return one?.help || GROUPS.find(({ id }) => id === this.group)?.says || ''
    }
  },
  methods: {
    nameOf,
    flipBooks,
    turn(mine) {
      this.mine = mine
      this.about = null
    },
    go(group) {
      this.group = group
      this.about = null
    },
    paint: (caseColor) => changeOptions({ caseColor })
  }
}
</script>
