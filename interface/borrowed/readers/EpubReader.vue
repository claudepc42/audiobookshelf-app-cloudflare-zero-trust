<script>
import Official from '@/components/readers/EpubReader.vue'
import bookRoom from '@/interface/borrowed/shared/book-room'

// The page of an epub, with the size of the room a theme gives it
export default {
  extends: Official,
  mixins: [bookRoom],
  methods: {
    initEpub() {
      Official.methods.initEpub.call(this)
      // It has only been told its size by now, and starts drawing in a moment
      this.measureRoom()
      if (this.room) Object.assign(this.rendition.settings, this.room)
    },
    refreshUI() {
      if (!this.room) return Official.methods.refreshUI.call(this)
      if (this.rendition?.manager) this.rendition.resize(this.room.width, this.room.height)
    },
    fits() {
      this.refreshUI()
    }
  }
}
</script>
