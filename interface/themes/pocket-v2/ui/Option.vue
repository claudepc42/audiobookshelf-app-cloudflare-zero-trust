<template>
  <!-- One setting: its name, and next to it a small switch, or a box that opens a list with everything there is to choose from. When
       there is no room for the box next to the name, it goes below -->
  <li class="p2-set" :class="{ on: open, idle: one.idle || one.locked, 'p2-set-tall': pictures }" :data-entry="one.id">
    <button v-if="one.kind === 'switch'" type="button" role="switch" class="p2-set-flip" :aria-checked="String(one.on)" :disabled="one.locked" @click="$emit('about'), $emit('toggle')"><span>{{ one.name }}</span><px-flip :on="one.on" /></button>
    <template v-else>
      <span class="p2-set-name" @click="$emit('about')"><i aria-hidden="true">{{ one.name }}</i><b>{{ one.name }}</b></span>
      <div v-if="pictures" class="p2-stickers">
        <button v-for="(choice, i) in one.choices" :key="choice" type="button" :class="{ on: choice === one.value }" :aria-pressed="String(choice === one.value)" @click="set(choice)"><img :src="one.pictures[i]" alt="" /><small>{{ one.choiceNames[i] }}</small></button>
      </div>
      <px-native v-else-if="one.kind === 'time'" kind="time" :name="one.name" :value="one.value" :text="timeText(one.value)" @pick="set" />
      <input v-else-if="one.kind === 'number' && !few" class="p2-field p2-set-field" type="number" inputmode="numeric" :min="one.from" :max="one.to" :value="one.value" :aria-label="one.name" @focus="$emit('about')" @change="number($event.target)" />
      <px-select v-else ref="select" :name="one.name" :choices="choices" :value="one.value" :text="one.kind === 'minutes' ? one.valueName : ''" @open="show" @shut="open = false" @pick="set">
        <!-- Any other number of minutes -->
        <template v-if="one.kind === 'minutes'" #last>
          <li class="p2-select-own"><form @submit.prevent="take"><input v-model="own" class="p2-field" type="number" inputmode="numeric" :min="one.from || 1" placeholder="Minutes" :aria-label="`${one.name}: other minutes`" /><button type="submit" class="p2-ib" aria-label="Take these minutes" :disabled="!(own > 0)"><px-icon n="check" /></button></form></li>
        </template>
      </px-select>
    </template>
  </li>
</template>

<script>
import { timeText } from '../words'
import PxFlip from './Flip.vue'
import PxIcon from './Icon.vue'
import PxNative from './Native.vue'
import PxSelect from './Select.vue'

// Up to so many numbers are a list. With more of them you type it in
const LIST = 60

export default {
  name: 'PxOption',
  components: { PxFlip, PxIcon, PxNative, PxSelect },
  // One entry of `settings`, of the settings page or of customize
  props: { one: { type: Object, required: true } },
  data: () => ({ open: false, own: '' }),
  computed: {
    pictures() {
      return !!this.one.pictures?.length
    },
    few() {
      const { from, to } = this.one
      return from !== null && to !== null && to - from <= LIST
    },
    choices() {
      const { kind, choices, choiceNames, from, to } = this.one
      if (kind === 'number') return Array.from({ length: to - from + 1 }, (_, i) => ({ id: String(from + i), name: String(from + i) }))
      return choices.map((id, i) => ({ id, name: choiceNames[i] || id }))
    }
  },
  methods: {
    timeText,
    show() {
      this.open = true
      this.own = ''
      this.$emit('about')
    },
    // The minutes you have typed
    take() {
      const minutes = String(Math.round(this.own))
      this.$refs.select.shut()
      this.set(minutes)
    },
    set(value) {
      this.$emit('about')
      if (value && value !== this.one.value) this.$emit('set', value)
    },
    // What doesn't fit becomes the next number that does
    number(field) {
      const { from, to, value } = this.one
      const typed = Math.round(Number(field.value))
      const fits = field.value.trim() && Number.isFinite(typed) ? String(Math.min(to ?? Infinity, Math.max(from ?? 0, typed))) : value
      field.value = fits
      this.set(fits)
    }
  }
}
</script>
