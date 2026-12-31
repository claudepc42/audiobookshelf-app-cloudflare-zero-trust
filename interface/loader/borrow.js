import Vue from 'vue'
import { drawnAround, drawPiece, factsOf, listed, listened, offer, safetyNet } from './draw'
import { follow, list } from './entries'
import { openLayer } from './layer'
import { living } from './living'
import { beforeLook, isElsewhere, pieceFor } from './themes'

// What the app gives a card it puts into a grid by hand
const BY_HAND = ['absolute', 'top-0', 'left-0']

// What parts leave to their successors while another theme takes over, see `carries`. part -> { name: value }
const left = new Map()

/* Borrows a part of the official app. Its component is used as it is: everything it does keeps running and official updates
   keep coming in. Only the drawing goes to the theme. When no theme draws it, the official drawing shows, unchanged.

     part      its name on the parts list, or (vm) => name when one component is several parts
     uses      every name of the official component this relies on. A check after each official update looks for them
     shown     (vm) => whether there is anything to draw
     facts     { name: (vm) => value }  what the theme gets
     act       (vm) => ({ name: function })  what the theme can do
     parts     { name: { facts, act, shown } }  smaller parts inside it, where the official drawing says <theme-part name="…">.
               One with an official component of its own just says { draw: (h, vm) => that component, shown }. When a theme
               puts one somewhere else but doesn't draw it, it gets what stands between those tags, or official: (h, vm) => …
     about     { name: (vm) => of }  what NanoHive's features on this screen are about, so nobody has to say :of there
     ready     (vm) => whether there is anything to know yet. Before that, none of its parts are shown
     entries   (vm) => [{ id, card, … }]  for a list: which cards of the app know about its entries, see entries.js. The facts
               of each are in vm.entries, and vm.cardOf(id) does something with one. entriesFor: the part that shows them,
               when it is one of the smaller ones
     logic     what NanoHive's features add to it: more of a Vue component, on top of the official one
     only      [ names ]  there is only one of it, such as the player. A theme can still show it in several places
     popups    true: the pop-ups in its official drawing stay, for the theme's buttons to open
     keeps     a pattern for tags: these components in its official drawing go on running where nobody sees them, because they
               know or make something the facts are about
     holder    the element around a piece, when the official code looks for one, such as the page that scrolls
     carries   [ names ]  what of its data must not get lost when another theme takes over: what you have typed, what is open. For a
               component inside another one. Each theme draws the screen around it in its own way, so there is a new one then, and
               it goes on with these. vm.takesOver() says whether it is about to: then it must not start from the beginning
     standIns  { ref: html }  elements the official code writes to, for while its own drawing is not there
     quiet     official methods that must do nothing while a theme draws, such as swipes that listen on the whole page
     leave     (vm, piece) => runs while the old drawing is still there, before another one takes over. piece: who drew it
     taken     (vm) => runs when a theme takes over the drawing
     back      (vm) => runs when the official drawing has returned
     arrived   (vm) => runs when the new drawing is there, whoever it is by
     layer     true: it is a pop-up, with `show` to open and close it. Adds the fact `open` and the action `close`. When there
               is more to closing it: { close: (vm) => … }
     frame     it goes around something else, which a piece gets as its slots. true: it is a frame in the app as well, such as
               that of a pop-up. Otherwise (drawing, h) => [ … ]  what of the official drawing that is
     screen    true: a piece can draw it, or else go around the official drawing, which it gets as its slot
     tile      { id: (vm) => id, text: (vm) => yes/no }  a card in a grid. A piece gets a box with that id, exactly vm.width by
               vm.height, and the place in the grid goes along when another theme draws it. Adds the facts `width`, `height`
               and `showText`: whether there is room for text under it */
export function borrow(Official, spec) {
  const { layer, tile, holder, ready = () => true } = spec
  const facts = {
    ...(layer && { open: (vm) => !!vm.show }),
    ...spec.facts,
    ...(tile && { width: (vm) => vm.width, height: (vm) => vm.height, showText: (vm) => !!tile.text(vm) })
  }
  const actOf = (vm) => ({ ...spec.act?.(vm), ...(layer && { close: () => vm.closeLayer() }) })
  const quiet = {}
  ;(spec.quiet || []).forEach((name) => {
    quiet[name] = function (...args) {
      if (!this.piece) return Official.methods[name].apply(this, args)
    }
  })
  return {
    extends: Official,
    mixins: [spec.entries ? list : {}, spec.logic || {}, safetyNet],
    // What a list of such cards knows about each of them
    entryFacts: spec.facts,
    computed: {
      partName() {
        return typeof spec.part === 'function' ? spec.part(this) : spec.part
      },
      // Whether a theme shows the entries by itself
      listed() {
        return !!spec.entries && !!pieceFor(spec.entriesFor || this.partName)
      },
      facts() {
        return factsOf(listed(this.partName, 'facts', facts), this)
      },
      act() {
        return listened(() => this.partName, listed(this.partName, 'act', actOf(this)))
      },
      hosted() {
        const own = (name, { draw, official, shown = () => true, ...part }) => ({
          ...(draw ? { draw: (h) => draw(h, this) } : offer(name, part, this)),
          official: (h) => (official ? official(h, this) : between(Official.render.call(this, h), name)),
          shown: () => ready(this) && shown(this)
        })
        return Object.fromEntries(Object.entries(spec.parts || {}).map(([name, part]) => [name, own(name, part)]))
      }
    },
    watch: {
      listed: 'followEntries',
      piece(now, before) {
        spec.leave?.(this, before)
        if (now && !before) spec.taken?.(this)
        this.$nextTick(() => {
          this.putStandIns()
          if (before && !now) spec.back?.(this)
          spec.arrived?.(this)
        })
      }
    },
    methods: {
      ...quiet,
      putStandIns() {
        if (!this.piece) return
        Object.keys(spec.standIns || {}).forEach((ref) => {
          if (this.$refs[ref]) return
          const holder = document.createElement('div')
          holder.innerHTML = spec.standIns[ref]
          this.$refs[ref] = holder.firstElementChild
        })
      },
      followEntries() {
        this.unfollow?.()
        this.unfollow = this.listed ? follow(this, spec.entries) : null
      },
      isShown() {
        return !spec.shown || spec.shown(this)
      },
      leaveBehind() {
        left.set(this.partName, Object.fromEntries(spec.carries.map((name) => [name, this[name]])))
        // By then everything has been drawn
        this.$nextTick(() => left.delete(this.partName))
      },
      takesOver() {
        return left.has(this.partName)
      },
      closeLayer() {
        if (layer.close) layer.close(this)
        else this.show = false
      },
      aboutOf(name) {
        const about = spec.about?.[name]
        return about && (ready(this) ? about(this) : {})
      },
      drawPart(h) {
        return drawPiece(h, this.piece, this.partName, this.facts, this.act, this.slotsFor(h))
      },
      // Only drawn when the piece has a <slot />
      slotsFor(h) {
        if (spec.frame === true) return this.$scopedSlots
        const official = () => Official.render.call(this, h)
        if (spec.frame) return { default: () => spec.frame(official(), h) }
        // With `popups` they are drawn beside it, see below. Otherwise they are still in here
        return spec.screen && { default: () => [spec.popups ? without(official(), POPUPS) : official()] }
      }
    },
    created() {
      // From the start, so that what is inside it is made with these
      if (spec.carries) Object.assign(this, left.get(this.partName))
      this.placed = ['ThemePart', 'ScreenElsewhere'].includes(this.$parent?.$options.name)
      spec.only?.forEach((name) => Vue.set(living.parts, name, Object.freeze({ of: this, facts: () => this.facts, act: () => this.act, shown: () => this.partName === name && this.isShown() })))
    },
    beforeMount() {
      this.followEntries()
      this.putStandIns()
      this.drawnBy = this.piece
    },
    mounted() {
      if (spec.carries) {
        // Once more: many fill themselves only now
        Object.assign(this, left.get(this.partName))
        beforeLook.add(this.leaveBehind)
      }
      if (layer) this.layer = openLayer(this)
    },
    beforeUpdate() {
      // What is in a frame has changed
      if (layer && spec.frame) this.layer?.redraw()
      if (!tile || this.drawnBy === this.piece) return
      const { style, classList } = this.$el
      this.spot = { transform: style.transform, classes: BY_HAND.filter((name) => classList.contains(name)) }
    },
    updated() {
      this.putStandIns()
      this.drawnBy = this.piece
      if (!this.spot) return
      this.$el.style.transform = this.spot.transform
      this.$el.classList.add(...this.spot.classes)
      this.spot = null
    },
    beforeDestroy() {
      beforeLook.delete(this.leaveBehind)
      this.layer?.close()
      this.unfollow?.()
      spec.only?.forEach((name) => living.parts[name]?.of === this && Vue.delete(living.parts, name))
    },
    render(h) {
      // A theme only wants to know what this one knows
      if (this.placed && this.$scopedSlots.facts) return drawnAround(h, this, this.facts, this.act, this.isShown())
      const away = !layer && !tile && !this.placed && isElsewhere(this.partName)
      if (!this.piece && !away) return Official.render.call(this, h)
      // A pop-up is drawn on top of the page, see layer.js
      const drawing = away || layer || !this.isShown() ? h() : this.drawPart(h)
      if (tile) return h('div', { class: 'theme-tile', attrs: { id: tile.id(this) }, style: { width: `${this.width}px`, height: `${this.height}px` } }, [drawing])
      if (!holder && !spec.popups && !spec.keeps) return drawing
      const official = (spec.popups || spec.keeps) && Official.render.call(this, h)
      return h('div', holder || { class: 'theme-holder' }, [drawing, ...(spec.popups ? within(official, POPUPS) : []), spec.keeps && h('div', { key: 'kept', style: { display: 'none' } }, within(official, spec.keeps))])
    }
  }
}

// What stands between <theme-part name="…"> and its end in an official drawing
function between(vnode, name) {
  const { tag, propsData, children } = vnode?.componentOptions || {}
  if (tag === 'theme-part' && propsData.name === name) return children || []
  for (const inside of vnode?.children || children || []) {
    const found = between(inside, name)
    if (found) return found
  }
  return null
}

// The components in an official drawing whose tag fits, without the rest of it
export function within(vnode, which) {
  if (!vnode) return []
  if (which.test(vnode.componentOptions?.tag)) return [vnode]
  return (vnode.children || vnode.componentOptions?.children || []).flatMap((one) => within(one, which))
}
// And the other way round
function without(vnode, which) {
  if (vnode.children) vnode.children = vnode.children.filter((one) => !which.test(one.componentOptions?.tag)).map((one) => without(one, which))
  return vnode
}
// The page of a book brings a second one along for picking a folder. The one in the frame is always there and does the same
const POPUPS = /^(modals-(?!select-local-folder)|readers-)/
