<script>
// Draws one of sprites.js. u: how big one dot is
export default {
  name: 'PxSprite',
  functional: true,
  props: { rows: { type: Array, required: true }, u: { type: Number, default: 2 } },
  render(h, { props: { rows, u }, data }) {
    const dots = rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map((run) => h('rect', { attrs: { x: run.index, y, width: run[0].length, height: 1 } })))
    return h('svg', { ...data, class: ['p2-sprite', data.class, data.staticClass], attrs: { width: rows[0].length * u, height: rows.length * u, viewBox: `0 0 ${rows[0].length} ${rows.length}`, 'shape-rendering': 'crispEdges', fill: 'currentColor', 'aria-hidden': 'true' } }, dots)
  }
}
</script>
