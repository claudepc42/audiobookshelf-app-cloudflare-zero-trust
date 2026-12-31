import Vue from 'vue'
import { needRatings } from '../engine/ratings'
import { needExtras } from '../engine/series-extras'
import { factsOf } from './draw'
import { featuresOn } from './themes'

/* The entries of a list as facts. The app has a card or a row for each of them, which knows everything about its entry and
   can do everything with it. For a theme that draws the whole list by itself, every entry gets one of those too, only that
   nobody ever sees it. */
const unseen = new Map()
function unseenOf(Card) {
  if (!unseen.has(Card)) {
    unseen.set(Card, {
      extends: Card,
      // Some cards don't get their entry as a prop: the app hands it over by hand
      props: { entity: null, copy: null },
      created() {
        this.$watch('entity', (entity) => entity && this.setEntity(entity), { immediate: true })
        this.$watch('copy', (copy) => copy && this.setLocalLibraryItem?.(copy), { immediate: true })
      },
      render: (h) => h()
    })
  }
  return unseen.get(Card)
}

/* listOf(host) says what is in the list: [{ id, card, props, on, entity, copy }]. `entity` is for cards that get their entry
   by hand, `copy` its copy on this phone. host.cards follows the list. Gives back a function that ends it. */
export function follow(host, listOf) {
  // Among the facts of books and series are ratings and NanoHive's own covers. The app's cards only ask when they are drawn
  if (featuresOn()) {
    needRatings()
    needExtras()
  }
  function publish() {
    const made = new Map((this.$refs.cards || []).map((card) => [card.$vnode.key, card]))
    const cards = listOf(host)
      .map(({ id }) => made.get(id))
      .filter(Boolean)
    if (cards.length !== host.cards.length || cards.some((card, i) => card !== host.cards[i])) host.cards = cards
  }
  const all = new Vue({
    parent: host,
    render: (h) => h('div', listOf(host).map(({ id, card, props, on, entity, copy }) => h(unseenOf(card), { key: id, ref: 'cards', refInFor: true, props: { ...props, entity, copy }, on }))),
    mounted: publish,
    updated: publish
  }).$mount()
  return () => {
    all.$destroy()
    host.cards = []
  }
}

// For borrow(): a list with `cards`, their facts as `entries`, and cardOf(id) to do something with one of them
export const list = {
  data: () => ({ cards: [] }),
  computed: {
    entries() {
      return this.cards.map((card) => (card.asEntry = card.asEntry || factsOf(card.$options.entryFacts, card)))
    }
  },
  methods: {
    cardOf(id) {
      return this.cards.find((card) => card.$vnode.key === id)
    }
  }
}
