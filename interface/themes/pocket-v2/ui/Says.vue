<script>
/* What a button says. `all`: every other word it can say in this place. It takes as much room as the longest of them, so nothing
   next to it moves when another one comes */
export default {
  name: 'PxSays',
  functional: true,
  props: { word: { type: String, default: '' }, all: { type: Array, default: () => [] } },
  render: (h, { props: { word, all }, data }) => h('span', { ...data, class: ['p2-fits', data.class, data.staticClass] }, [h('span', word), ...all.filter((other) => other !== word).map((other) => h('i', { key: other, attrs: { 'aria-hidden': 'true' } }, other))])
}
</script>
