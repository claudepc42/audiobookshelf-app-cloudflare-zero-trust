<script>
import Official from '@/components/modals/CustomHeadersModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'headers',
  layer: true,
  carries: ['headersCopy', 'revealed', 'showAddHeader', 'newHeaderKey', 'newHeaderValue', 'formError'],
  uses: ['show', 'headersCopy', 'revealed', 'showAddHeader', 'newHeaderKey', 'newHeaderValue', 'formError', 'maskValue', 'removeHeader', 'submitForm'],
  facts: {
    headers: (vm) => Object.entries(vm.headersCopy).map(([name, value]) => ({ id: name, name, value: vm.revealed[name] ? String(value) : vm.maskValue(value), shown: !!vm.revealed[name] })),
    adding: (vm) => vm.showAddHeader,
    name: (vm) => vm.newHeaderKey,
    value: (vm) => vm.newHeaderValue,
    error: (vm) => vm.formError || ''
  },
  act: (vm) => ({
    reveal: (id) => vm.$set(vm.revealed, id, !vm.revealed[id]),
    remove: (id) => vm.removeHeader(id),
    add: () => (vm.showAddHeader = true),
    typeName: (text) => (vm.newHeaderKey = text),
    typeValue: (text) => (vm.newHeaderValue = text),
    save: () => vm.submitForm(),
    stop: () => (vm.showAddHeader = false)
  })
})
</script>
