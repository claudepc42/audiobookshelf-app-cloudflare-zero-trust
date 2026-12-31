<script>
// The small switch, only to look at: the line it stands in is what you press. mini: in menus
export default {
  name: 'PxFlip',
  functional: true,
  props: { on: Boolean, mini: Boolean },
  render: (h, { props: { on, mini }, data }) => h('i', { ...data, class: ['p2-flip', { 'p2-flip-on': on, 'p2-flip-mini': mini }, data.class, data.staticClass], attrs: { 'aria-hidden': 'true' } })
}
</script>
