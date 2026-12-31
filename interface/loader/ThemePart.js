import Vue from 'vue'
import { features } from '../engine'
import { parts } from '../parts'
import { drawnAround, drawPiece, isPlaced, offer, safetyNet } from './draw'
import { whileOpen } from './layer'
import { comesAndGoes, living } from './living'
import { officialParts } from './official-parts'
import { DEFAULT, draws, isElsewhere } from './themes'
import { belongsToScreen, unseen } from './unseen-screens'

/* <theme-part name="in-progress" /> puts a part here, on whatever screen this is, and the theme draws it. Nothing is added
   around the piece. `of` says what the part is about when the screen around it doesn't: a book, a series, a person.

   In an official screen, what stands between the tags is the official drawing, for when no theme has a piece.
   In a theme, <template #facts="{ facts, act }"> between them only takes what the part knows, see drawnAround() in draw.js. */

/* A NanoHive feature is a description of its logic, see engine/index.js. It runs once for each thing it is about. When a theme
   arranges a screen anew, the feature goes on running, and what you were typing is still there. */
const running = new Map()

function take(name, of, root) {
  const key = `${name} ${JSON.stringify(of)}`
  if (!running.has(key)) {
    const { facts, act, wanted, shown, always, ...logic } = features[name]
    const me = new Vue({ mixins: [logic], parent: root, computed: { of: () => of }, render: (h) => h() })
    running.set(key, { key, places: 0, logic: me, ...offer(name, { facts, act, shown }, me) })
  }
  const feature = running.get(key)
  feature.places++
  return feature
}
function giveBack(feature) {
  if (--feature.places) return
  running.delete(feature.key)
  feature.logic.$destroy()
}

const Feature = {
  name: 'ThemeFeature',
  mixins: [safetyNet],
  props: ['name', 'of'],
  computed: {
    partName() {
      return this.name
    }
  },
  created() {
    this.feature = take(this.name, this.of, this.$root)
  },
  mounted() {
    if (!this.feature.logic._isMounted) this.feature.logic.$mount()
    if (!parts[this.name].layer) return
    // NanoHive's own pop-ups see to the back button themselves, those of them that always did
    this.turn = whileOpen(this.feature.act.close)
    this.$watch(() => this.piece?.from !== DEFAULT && this.feature.facts.open, this.turn, { immediate: true })
  },
  destroyed() {
    this.turn?.(false)
    giveBack(this.feature)
  },
  render(h) {
    const { shown, facts, act } = this.feature
    return drawnAround(h, this, facts, act, shown()) || (shown() ? drawPiece(h, this.piece, this.name, facts, act) : h())
  }
}

// A feature that is only looked at has no logic to run. There can be dozens of them on a page of cards
const lookedAt = (name) => {
  const { facts, act, wanted, always, ...logic } = features[name]
  return !Object.keys(logic).length && !parts[name].layer
}

export default {
  name: 'ThemePart',
  mixins: [safetyNet],
  props: {
    name: { type: String, required: true },
    of: null,
    // It is all there is on this screen, so it has to scroll. NanoHive's pieces see to that themselves
    screen: Boolean
  },
  data: () => ({ unseen: null }),
  computed: {
    partName() {
      return this.name
    },
    about() {
      if (this.of !== undefined) return this.of
      for (let vm = this.$parent; vm; vm = vm.$parent) {
        const about = vm.aboutOf?.(this.name)
        if (about) return about
      }
      return {}
    },
    // Who knows the facts, when no logic has to run for them: the official screen around it, or for a mark just `of`
    offer() {
      const feature = features[this.name]
      const part = this
      const me = {
        get of() {
          return part.about
        }
      }
      if (feature) return lookedAt(this.name) ? offer(this.name, feature, me) : null
      for (let vm = this.$parent; vm; vm = vm.$parent) if (vm.hosted?.[this.name]) return vm.hosted[this.name]
      if (living.parts[this.name]) return { ...living.parts[this.name], facts: living.parts[this.name].facts(), act: living.parts[this.name].act() }
      return this.unseen?.screen.vm?.hosted[this.name] || null
    }
  },
  created() {
    this.placed = isPlaced(this)
  },
  // A part of a screen that isn't here
  beforeMount() {
    if (!features[this.name] && !this.offer && belongsToScreen(this.name)) this.unseen = unseen(this.name, this.about)
  },
  destroyed() {
    this.unseen?.end()
  },
  render(h) {
    const { name, about } = this
    const asked = !!this.$scopedSlots.facts
    // The theme has it somewhere else
    if (!this.placed && isElsewhere(name)) return h()
    if (features[name]) {
      // Without a piece, the phone or the app has a way of its own for it
      if (!draws(name, about) || !(this.piece || asked)) return h()
      if (asked && this.offer) return drawnAround(h, this, this.offer.facts, this.offer.act)
      const drawing = this.offer ? drawPiece(h, this.piece, name, this.offer.facts, this.offer.act) : h(Feature, { key: `${name} ${JSON.stringify(about)}${asked ? ' facts' : ''}`, props: { name, of: about }, scopedSlots: { ...this.$scopedSlots } })
      if (asked) return drawing
      return this.screen && this.piece.from !== DEFAULT ? h('div', { class: 'theme-screen' }, [drawing]) : drawing
    }
    if (this.offer) {
      const { draw, official, shown, facts, act } = this.offer
      if (asked && facts) return drawnAround(h, this, facts, act, shown())
      if (!draw && !this.piece) return this.$slots.default?.[0] || (this.placed && this.asInTheApp(h, official)) || h()
      if (!shown()) return h()
      return draw ? draw(h) : drawPiece(h, this.piece, name, facts, act)
    }
    if (this.unseen || comesAndGoes(name)) return h()
    const official = officialParts[name]
    return official ? h(official.is, { props: official.props?.(about), scopedSlots: { ...this.$scopedSlots } }) : this.missing(h)
  },
  methods: {
    // The theme has it here, but doesn't draw it
    asInTheApp(h, official) {
      const drawing = official?.(h)
      return drawing?.length && h('div', { class: 'theme-holder' }, drawing)
    },
    missing(h) {
      console.error(`[interface] "${this.name}" can only be put here when a theme has a piece for it`)
      return h()
    }
  }
}
