<script>
import Official from '@/components/tables/TracksTable.vue'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'book-tracks',
  carries: ['showTracks'],
  uses: ['showTracks', 'tracks'],
  facts: {
    tracks: (vm) => vm.tracks.map(({ index, title, metadata, duration }) => ({ id: index, name: metadata?.filename || title || '', seconds: duration || 0 }))
  }
})
</script>
