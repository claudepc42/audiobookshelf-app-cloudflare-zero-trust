<script>
import Official from '@/components/modals/TidyAuthorsModal.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'tidy-authors',
  layer: true,
  uses: ['show', 'loading', 'authorlessAuthors', 'removing', 'init', 'removeAll'],
  logic: {
    data: () => ({ gone: null }),
    methods: {
      init() {
        this.gone = null
        return Official.methods.init.call(this)
      },
      async removeAll() {
        const before = this.authorlessAuthors.length
        await Official.methods.removeAll.call(this)
        this.gone = before - this.authorlessAuthors.length
      }
    }
  },
  facts: {
    loading: (vm) => vm.loading,
    authors: (vm) => vm.authorlessAuthors.map(({ id, name }) => ({ id, name: name || '' })),
    removing: (vm) => vm.removing,
    gone: (vm) => vm.gone
  },
  act: (vm) => ({ removeAll: () => vm.removeAll() })
})
</script>
