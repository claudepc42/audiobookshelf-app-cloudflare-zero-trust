<script>
import Official from '@/components/readers/PdfReader.vue'
import bookRoom from '@/interface/borrowed/shared/book-room'

// A page of a PDF, as wide as the room a theme gives it
export default {
  extends: Official,
  mixins: [bookRoom],
  computed: {
    pdfWidth() {
      return this.room ? this.room.width : Official.computed.pdfWidth.call(this)
    },
    pdfHeight() {
      return this.room ? this.room.height : Official.computed.pdfHeight.call(this)
    }
  }
}
</script>
