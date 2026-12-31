// Hands what a part knows on to the piece around it: <theme-part name="tabs"><template #facts="part"><px-know :part="part" @know="tabs = $event" /></template></theme-part>
export default {
  name: 'PxKnow',
  props: { part: { type: Object, required: true } },
  created() {
    this.$emit('know', this.part)
  },
  destroyed() {
    this.$emit('know', null)
  },
  render: (h) => h()
}
