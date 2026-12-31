import { parts } from '../parts'
import { activeId, chainOf, OFFICIAL, optionsOf, pieceFailed, pieceFor } from './themes'

// Drawing a part with a theme's piece. What official parts and the engine's own have in common.

// The checks listen here to see which actions a piece really calls
export const calls = { heard: null }

// Only what is on the parts list gets to a theme. kind: facts or act
export const listed = (part, kind, all) => Object.fromEntries(Object.entries(all).filter(([name]) => name in (parts[part]?.[kind] || {})))

export function listened(partName, act) {
  const out = {}
  Object.keys(act).forEach((name) => {
    out[name] = (...args) => {
      calls.heard?.push([partName(), name, args])
      return act[name](...args)
    }
  })
  return Object.freeze(out)
}

/* What a piece gets as `facts`. Each fact is looked up when the piece reads it, so a piece is only drawn again when something
   it really shows has changed. `me` is whatever knows the facts: a feature's logic or a borrowed official part. */
export function factsOf(facts, me) {
  const live = {}
  Object.keys(facts).forEach((name) => Object.defineProperty(live, name, { enumerable: true, get: () => facts[name](me) }))
  return Object.freeze(live)
}

// Everything that is needed to draw one part, seen from `me`
export const offer = (name, { facts, act, shown }, me) => ({
  facts: factsOf(listed(name, 'facts', facts), me),
  act: listened(() => name, listed(name, 'act', act(me))),
  shown: () => !shown || shown(me)
})

// `slots` only for a part that is a frame around something else. A copy, because Vue marks them as never changing when they do
export function drawPiece(h, piece, name, facts, act, slots) {
  const key = `${piece.id}:${name}`
  const drawing = h(piece.component, {
    key,
    // Whatever stands inside it was put there by a theme, see isPlaced(), and what goes wrong in there is its fault, see drawnIn()
    themePiece: { piece, name },
    props: { facts, act, options: optionsOf(piece.from) },
    ...(slots && { scopedSlots: { ...slots } })
  })
  // A guest: a single piece of a theme that is not on. What is around it says where it is from, so its styles come along
  const guest = activeId() !== OFFICIAL && !chainOf(activeId()).includes(piece.from)
  return guest ? h('div', { key, class: ['theme-holder', `t-${piece.from}`] }, [drawing]) : drawing
}

/* <theme-part name="…"><template #facts="{ facts, act }">…</template></theme-part>   for a theme that only wants to know what a part
   knows, and draws something of its own with it. Gives back that drawing, or nothing when nobody asked for it this way */
export function drawnAround(h, vm, facts, act, shown = true) {
  const own = vm.$scopedSlots.facts
  if (!own) return null
  const drawing = shown ? own({ facts, act }) || [] : []
  return drawing.length === 1 ? drawing[0] : h('div', { class: 'theme-holder' }, drawing)
}

// Whether a theme put this component where it is, and not the app: somewhere around its tag there is a piece
export function isPlaced(vm) {
  for (let around = vm.$vnode?.context; around; around = around.$vnode?.context) if (around.$vnode?.data?.themePiece || around.$options.name === 'ScreenElsewhere') return true
  return false
}

// The piece something stands in, out of those the component `net` drew. When two things in it crash at once, net.piece is already
// the next one in line, and that one has done nothing wrong
function drawnIn(net, vm) {
  let drawn = { piece: net.piece, name: net.partName }
  for (let one = vm; one && one !== net; one = one.$parent) drawn = one.$vnode?.data?.themePiece || drawn
  return drawn
}

// For the component around a piece, which knows the `partName`. If the piece crashes, the next one in line takes over
export const safetyNet = {
  computed: {
    piece() {
      return pieceFor(this.partName)
    }
  },
  errorCaptured(error, vm, where) {
    // Only what the piece does counts. What another piece draws with these facts is that one's own, so its safety net gets it
    if (!this.piece || vm === this || this.$scopedSlots.facts) return
    const { piece, name } = drawnIn(this, vm)
    pieceFailed(piece, name, error, where)
    return false
  }
}
