<template>
  <dl class="pk-table">
    <template v-for="row in links">
      <dt :key="`${row.name} name`">{{ row.name }}</dt>
      <dd :key="row.name"><button v-for="one in row.list" :key="one.id" type="button" class="pk-link" @click="row.go(one.id)">{{ one.name }}{{ one.number ? ` #${one.number}` : '' }}</button></dd>
    </template>
    <template v-for="[name, value] in plain">
      <dt :key="`${name} name`">{{ name }}</dt>
      <dd :key="name">{{ value }}</dd>
    </template>
  </dl>
</template>

<script>
import { size, span } from '../words'

export default {
  props: ['facts', 'act', 'options'],
  computed: {
    links() {
      const { facts, act } = this
      return [
        { name: 'Series', list: facts.series, go: act.showSeries },
        { name: 'Author', list: facts.authors, go: act.showAuthor },
        { name: 'Voice', list: facts.narrators, go: act.showNarrator },
        { name: 'Genre', list: facts.genres, go: act.showGenre },
        { name: 'Tags', list: facts.tags, go: act.showTag }
      ].filter(({ list }) => list.length)
    },
    plain() {
      const { podcastAuthor, year, seconds, publisher, size: bytes, language, podcastType } = this.facts
      return [
        ['Author', podcastAuthor],
        ['Length', seconds ? span(seconds) : ''],
        ['Year', year],
        ['Publisher', publisher],
        ['Language', language],
        ['Type', podcastType],
        ['Size', size(bytes)]
      ].filter(([, value]) => value)
    }
  }
}
</script>
