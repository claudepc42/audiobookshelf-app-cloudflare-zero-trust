<template>
  <!-- A box that opens a list with every choice there is. It is as wide as the longest of them, so it stays as it is when you pick
       another one. The list hangs below the box, or above it where there is more room -->
  <span class="p2-select" :class="{ 'p2-select-open': open }" @keydown.esc.stop="shut">
    <button ref="box" type="button" class="p2-select-box" aria-haspopup="listbox" :aria-expanded="String(open)" :aria-label="`${name}: ${now}`" @click="open ? shut() : show()">
      <px-says :word="now" :all="choices.map((one) => one.name)" /><slot name="mark" /><px-icon :n="open ? 'chevron-up' : 'chevron-down'" :s="20" />
    </button>
    <template v-if="open">
      <!-- A tap beside the list only closes it -->
      <i class="p2-select-away" @click.stop="shut" />
      <ul ref="list" class="p2-select-list" :class="{ 'p2-select-up': up }" :style="{ maxHeight: `${room}px` }" role="listbox" :aria-label="name">
        <li v-for="one in choices" :key="one.id" role="option" :aria-selected="String(one.id === value)" :data-entry="one.id"><button type="button" :class="{ on: one.id === value }" @click="take(one.id)">{{ one.name }}<slot name="more" :one="one" /></button></li>
        <slot name="last" />
      </ul>
    </template>
  </span>
</template>

<script>
import { closesWithBack } from '@/interface/kit'
import PxIcon from './Icon.vue'
import PxSays from './Says.vue'

const LINE = 41
// Up to so many are all there to see. With more of them it is so many lines high, and the half one says that it goes on
const ALL = 8
const SOME = 6.5

export default {
  name: 'PxSelect',
  components: { PxIcon, PxSays },
  // choices: [{ id, name }]
  props: { name: { type: String, default: '' }, choices: { type: Array, required: true }, value: { type: String, default: '' }, text: { type: String, default: '' } },
  data: () => ({ open: false, up: false, room: 0 }),
  computed: {
    now() {
      return this.text || this.choices.find((one) => one.id === this.value)?.name || this.value
    }
  },
  created() {
    this.turn = closesWithBack(() => this.shut())
  },
  beforeDestroy() {
    this.turn(false)
  },
  methods: {
    show() {
      // Everything around it that would cut the list off
      const edge = { top: 0, bottom: window.innerHeight }
      for (let e = this.$el.parentElement; e; e = e.parentElement) {
        if (getComputedStyle(e).overflowY === 'visible') continue
        const { top, bottom } = e.getBoundingClientRect()
        edge.top = Math.max(edge.top, top)
        edge.bottom = Math.min(edge.bottom, bottom)
      }
      const box = this.$refs.box.getBoundingClientRect()
      const [above, below] = [box.top - edge.top - 8, edge.bottom - box.bottom - 8]
      const wanted = (this.choices.length > ALL ? SOME : this.choices.length + (this.$slots.last ? 1 : 0)) * LINE + 6
      this.up = below < wanted && above > below
      this.room = Math.max(LINE * 2.5, Math.min(wanted, this.up ? above : below))
      this.open = true
      this.turn(true)
      // It opens near what is chosen
      this.$nextTick(() => {
        const { list } = this.$refs
        const chosen = list?.querySelector('.on')
        if (chosen) list.scrollTop = chosen.parentElement.offsetTop - LINE * 2
      })
      this.$emit('open')
    },
    shut() {
      if (this.open) this.$emit('shut')
      this.open = false
      this.turn(false)
    },
    take(id) {
      this.shut()
      this.$emit('pick', id)
    }
  }
}
</script>
