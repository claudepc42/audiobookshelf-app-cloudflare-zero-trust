<script>
import Official from '@/pages/bookshelf/authors.vue'
import { photoOfAuthor } from '@/interface/borrowed/shared/author-photo'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'author-list',
  uses: ['authors', 'init', 'currentLibraryId'],
  logic: {
    data: () => ({ asked: false }),
    methods: {
      async init() {
        await Official.methods.init.call(this)
        this.asked = !!this.currentLibraryId
      }
    }
  },
  facts: {
    entries: (vm) => vm.authors.map((author) => ({ id: author.id, name: author.name || '', books: author.numBooks || 0, photo: photoOfAuthor(author) })),
    total: (vm) => vm.authors.length,
    loading: (vm) => !!vm.$store.state.user.user && !vm.asked && !vm.authors.length,
    offline: (vm) => !vm.$store.state.user.user
  },
  act: (vm) => ({ open: (id) => vm.$router.push(`/bookshelf/library?filter=authors.${vm.$encode(id)}`) })
})
</script>
