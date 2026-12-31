<script>
import icons from '../icons'

// <px-icon n="search" :s="24" />   Of a name that isn't in icons.js there is nothing to see
export default {
  name: 'PxIcon',
  functional: true,
  props: { n: { type: String, required: true }, s: { type: Number, default: 24 } },
  render: (h, { props, data }) =>
    h('svg', {
      ...data,
      class: ['p2-icon', data.class, data.staticClass],
      attrs: { viewBox: '0 0 24 24', width: props.s, height: props.s, fill: 'currentColor', 'aria-hidden': 'true' },
      domProps: { innerHTML: icons[props.n] || '' }
    })
}
</script>
