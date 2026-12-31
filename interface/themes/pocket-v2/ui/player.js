import { clock } from '../words'

// What the small and the big player reckon from the same facts
export default {
  computed: {
    // Whether the first bar is that of the chapter. Without chapters there is only the book
    byChapter() {
      const { chapter, barShows, bothBars } = this.facts
      return !!chapter && (barShows === 'chapter' || !!bothBars)
    },
    stretch() {
      const { chapter, length } = this.facts
      return this.byChapter ? { start: chapter.start, end: chapter.end } : { start: 0, end: length }
    },
    // How far through it you are, from 0 to 1
    share() {
      return this.shareOf(this.stretch)
    },
    title() {
      const { chapter, title } = this.facts
      return chapter?.title ? (/^\d+$/.test(chapter.title) ? `Chapter ${chapter.title}` : chapter.title) : title
    },
    // Times pass faster when you listen faster, if you want to see it that way
    pace() {
      return this.facts.timesFollowSpeed ? this.facts.speed || 1 : 1
    }
  },
  methods: {
    shareOf({ start, end }) {
      return end > start ? Math.max(0, Math.min(1, (this.facts.position - start) / (end - start))) : 0
    },
    passed({ start }) {
      return clock((this.facts.position - start) / this.pace)
    },
    left({ end }) {
      return `-${clock((end - this.facts.position) / this.pace)}`
    },
    sleepText() {
      const { sleepLeft } = this.facts
      return sleepLeft === null || sleepLeft === undefined ? '' : sleepLeft >= 60 ? `${Math.ceil(sleepLeft / 60)}m` : `${Math.ceil(sleepLeft)}s`
    }
  }
}
