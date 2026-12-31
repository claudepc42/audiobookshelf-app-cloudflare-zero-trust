import { app } from '@/interface/engine/app'
import { coverOf } from '@/interface/engine/covers'

export const sizeOf = (item) => (item.localFiles || []).reduce((sum, { size }) => sum + (size || 0), 0)

// What a list of downloads says about each of them
export function itemFacts(item) {
  const { metadata = {}, tracks, episodes, ebookFile } = item.media || {}
  const progress = item.mediaType === 'book' ? app.store.getters['globals/getLocalMediaProgressById'](item.id) : null
  return {
    id: item.id,
    title: metadata.title || '',
    author: metadata.authorName || metadata.author || '',
    cover: coverOf(item),
    kind: item.mediaType || 'book',
    tracks: (item.mediaType === 'book' && tracks?.length) || 0,
    episodes: episodes?.length || 0,
    ebook: ebookFile?.ebookFormat || '',
    size: sizeOf(item),
    percent: Math.round(Math.min(1, progress?.progress || progress?.ebookProgress || 0) * 100),
    finished: !!progress?.isFinished
  }
}

// These pages fill up without saying when they are done. For their `logic`: `asked` is yes from then on
export const says = (Official) => ({
  data: () => ({ asked: false }),
  methods: {
    async init() {
      await Official.methods.init.call(this)
      this.asked = true
    }
  }
})
