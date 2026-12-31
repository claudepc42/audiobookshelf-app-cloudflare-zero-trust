<script>
// Draws one of pictures.js in the four greens: # dark, x a little lighter, o lighter still, : light. u: how big one dot is
const TONES = { '#': 0, x: 1, o: 2, ':': 3 }

export default {
  name: 'PxPicture',
  functional: true,
  props: { rows: { type: Array, required: true }, u: { type: Number, default: 3 } },
  render(h, { props: { rows, u }, data }) {
    const wide = Math.max(...rows.map((row) => row.length))
    const dots = rows.flatMap((row, y) => [...row.matchAll(/#+|x+|o+|:+/g)].map((run) => h('rect', { attrs: { x: run.index, y, width: run[0].length, height: 1 }, style: { fill: `var(--p2-${TONES[run[0][0]]})` } })))
    return h('svg', { ...data, class: ['p2-sprite', data.class, data.staticClass], attrs: { width: wide * u, height: rows.length * u, viewBox: `0 0 ${wide} ${rows.length}`, 'shape-rendering': 'crispEdges', 'aria-hidden': 'true' } }, dots)
  }
}
</script>
