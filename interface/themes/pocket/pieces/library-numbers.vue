<template>
  <section>
    <h2 class="pk-h">In this library</h2>
    <dl class="pk-table">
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
      return [['Books', books], ['Authors', authors], ['Series', series], ['Genres', genres], ['Length', span(seconds)], ['Size', size(bytes)]]
    }
  }
}
</script>
