<script>
import Official from '@/components/cards/AuthorCard.vue'
import { photoOfAuthor } from '@/interface/borrowed/shared/author-photo'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'author-card',
  tile: { id: (vm) => `author-card-${vm.authorId}`, text: () => false },
  uses: ['_author', 'authorId', 'name', 'numBooks', 'width', 'height'],
  facts: {
    id: (vm) => vm.authorId || '',
    name: (vm) => vm.name,
    books: (vm) => vm.numBooks,
    photo: (vm) => photoOfAuthor(vm._author)
  },
  act: (vm) => ({ open: () => vm.$router.push(`/bookshelf/library?filter=authors.${vm.$encode(vm.authorId)}`) })
})
</script>
