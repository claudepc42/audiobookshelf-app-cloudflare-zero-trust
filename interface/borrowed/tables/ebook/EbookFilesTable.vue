<script>
import Official from '@/components/tables/ebook/EbookFilesTable.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'book-ebooks',
  carries: ['showFiles'],
  uses: ['showFiles', 'ebookFiles', 'userCanUpdate', 'libraryIsAudiobooksOnly', 'readEbook', 'selectedFile', 'updateEbookStatus'],
  facts: {
    files: (vm) => vm.ebookFiles.map(({ ino, metadata, isSupplementary }) => ({ id: ino, name: metadata?.filename || '', main: !isSupplementary })),
    canChange: (vm) => vm.userCanUpdate && !vm.libraryIsAudiobooksOnly
  },
  act: (vm) => ({
    read: (id) => vm.readEbook(id),
    changeMain(id) {
      vm.selectedFile = vm.ebookFiles.find((file) => file.ino === id)
      vm.updateEbookStatus()
    }
  })
})
</script>
