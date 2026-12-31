<template>
  <dl class="p2-table">
    <template v-for="row in links">
      <dt :key="`${row.name} name`">{{ row.name }}</dt>
      <dd :key="row.name"><button v-for="one in row.list" :key="one.id" type="button" class="p2-link" @click="row.go(one.id)">{{ one.name }}{{ one.number ? ` #${one.number}` : '' }}</button></dd>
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
      const { facts, act, $strings } = this
      return [
        { name: $strings.LabelSeries, list: facts.series, go: act.showSeries },
        { name: $strings.LabelAuthor, list: facts.authors, go: act.showAuthor },
        { name: 'Voice', list: facts.narrators, go: act.showNarrator },
        { name: $strings.LabelGenre, list: facts.genres, go: act.showGenre },
        { name: $strings.LabelTags, list: facts.tags, go: act.showTag }
      ].filter(({ list }) => list.length)
    },
    plain() {
      const { podcastAuthor, year, seconds, publisher, size: bytes, language, podcastType } = this.facts
      const { $strings } = this
      return [
        [$strings.LabelAuthor, podcastAuthor],
        ['Length', seconds ? span(seconds) : ''],
        [$strings.LabelYear, year],
        ['Publisher', publisher],
        [$strings.LabelLanguage, language],
        [$strings.LabelType, podcastType],
        [$strings.LabelSize, size(bytes)]
      ].filter(([, value]) => value)
    }
  }
}
</script>
