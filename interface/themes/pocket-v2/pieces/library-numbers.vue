<template>
  <section>
    <h2 class="p2-h">In this library</h2>
    <dl class="p2-table">
      <template v-for="[name, value] in rows"><dt :key="`${name} name`">{{ name }}</dt><dd :key="name">{{ value }}</dd></template>
    </dl>
  </section>
</template>

<script>
import { size, span } from '../words'

export default {
  props: ['facts', 'act', 'options'],
  computed: {
    rows() {
      const { books, authors, series, genres, seconds, size: bytes } = this.facts
      const { LabelBooks, LabelAuthors, LabelSeries, LabelGenres, LabelSize } = this.$strings
      return [[LabelBooks, books], [LabelAuthors, authors], [LabelSeries, series], [LabelGenres, genres], ['Length', span(seconds)], [LabelSize, size(bytes)]]
    }
  }
}
</script>
