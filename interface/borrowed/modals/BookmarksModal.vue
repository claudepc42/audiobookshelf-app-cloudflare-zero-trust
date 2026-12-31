<script>
import Official from '@/components/modals/BookmarksModal.vue'
import { borrow } from '@/interface/loader/borrow'

// A bookmark has no id of its own. There is only ever one at the same second
const at = (vm, time) => vm.bookmarks.find((bookmark) => bookmark.time === time)

export default borrow(Official, {
  part: 'bookmarks',
  layer: true,
  uses: ['show', 'bookmarks', 'currentTime', '_playbackRate', 'canCreateBookmark', 'showBookmarkTitleInput', 'selectedBookmark', 'newBookmarkTitle', 'bookmarkPlaceholder', 'clickBookmark', 'editBookmark', 'deleteBookmark', 'createBookmark', 'submitBookmark'],
  facts: {
    bookmarks: (vm) => vm.bookmarks.map(({ title, time }) => ({ id: time, title: title || '', time, here: time === vm.currentTime })),
    position: (vm) => vm.currentTime,
    speed: (vm) => vm._playbackRate,
    canAdd: (vm) => vm.canCreateBookmark && !vm.showBookmarkTitleInput,
    writing: (vm) => vm.showBookmarkTitleInput,
    renaming: (vm) => (vm.showBookmarkTitleInput && vm.selectedBookmark ? vm.selectedBookmark.time : null),
    draft: (vm) => vm.newBookmarkTitle,
    hint: (vm) => (vm.showBookmarkTitleInput ? vm.bookmarkPlaceholder() : '')
  },
  act: (vm) => ({
    go: (id) => vm.clickBookmark(at(vm, id)),
    rename: (id) => vm.editBookmark(at(vm, id)),
    remove: (id) => vm.deleteBookmark(at(vm, id)),
    add: () => vm.createBookmark(),
    type: (text) => (vm.newBookmarkTitle = text),
    save: () => vm.submitBookmark(),
    stop: () => (vm.showBookmarkTitleInput = false)
  })
})
</script>
