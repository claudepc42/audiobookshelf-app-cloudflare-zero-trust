<script>
// Progress in blocks, like the life points of a game. n: how many blocks
export default {
  name: 'PxBar',
  functional: true,
  props: { pct: { type: Number, default: 0 }, n: { type: Number, default: 14 } },
  render: (h, { props: { pct, n }, data }) =>
    h('span', { ...data, class: ['pk-hp', data.class, data.staticClass], attrs: { role: 'progressbar', 'aria-valuenow': Math.round(pct), 'aria-valuemin': 0, 'aria-valuemax': 100 } }, Array.from({ length: n }, (_, i) => h('i', { class: { f: (i + 0.5) / n < pct / 100 || (pct > 0 && !i) } })))
}
</script>
