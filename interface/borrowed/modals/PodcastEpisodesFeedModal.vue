<script>
import Official from '@/components/modals/PodcastEpisodesFeedModal.vue'
import { plainText } from '@/interface/engine/text'
import { borrow } from '@/interface/loader/borrow'

export default borrow(Official, {
  part: 'new-episodes',
  layer: true,
  carries: ['selectedEpisodes'],
  uses: ['show', 'episodes', 'itemEpisodeMap', 'selectedEpisodes', 'episodesSelected', 'selectEpisode', 'downloadEpisodes'],
  facts: {
    entries: (vm) =>
      vm.episodes.map(({ title, subtitle, episode, publishedAt, enclosure }, i) => ({
        id: i,
        title: title || '',
        text: subtitle ? plainText(subtitle).trim() : '',
        number: String(episode || ''),
        published: publishedAt || null,
        there: !!vm.itemEpisodeMap[enclosure?.url],
        chosen: !!vm.selectedEpisodes[String(i)]
      })),
    chosen: (vm) => vm.episodesSelected.length
  },
  act: (vm) => ({
    toggle: (id) => vm.selectEpisode(vm.episodes[id], id),
    add: () => vm.downloadEpisodes()
  })
})
</script>
