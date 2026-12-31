<template>
  <section class="p2-ratings">
    <h2 class="p2-h">Ratings<template v-if="facts.count"> {{ facts.average.toFixed(1) }} from {{ facts.count }}</template></h2>
    <!-- Your stars and what you can do with them belong together -->
    <div v-if="facts.canRate" class="p2-box p2-own">
      <div class="p2-own-stars">
        <span>{{ facts.mine ? `You: ${starText(facts.mine.stars, facts.step)}` : 'Your stars?' }}</span>
        <px-stars pick :value="facts.mine ? facts.mine.stars : 0" :step="facts.step" :u="3" @pick="act.rate($event)" />
      </div>
      <p v-if="facts.mine && facts.mine.review" class="p2-own-review">{{ facts.mine.review }}</p>
      <div class="p2-words"><px-word :word="facts.mine && facts.mine.review ? 'Change it' : 'Write a review'" @click="write" /><span v-if="facts.status && !open">{{ says }}</span></div>
    </div>
    <ul v-if="others.length" class="p2-voices">
      <li v-for="one in all ? others : others.slice(0, 1)" :key="one.id" :data-entry="one.id">
        <px-cover :src="one.photo" none="user" />
        <div><b>{{ one.name || 'Somebody' }}{{ one.hidden ? ' (hidden)' : '' }}</b><px-stars :value="one.stars" /><p v-if="one.review">{{ one.review }}</p><small v-if="one.when">{{ day(one.when) }}</small></div>
        <button v-if="one.canRemove" type="button" class="p2-ib" :aria-label="`Options for what ${one.name || 'somebody'} wrote`" @click="about = one"><px-icon n="dots" :s="22" /></button>
      </li>
    </ul>
    <px-more v-if="others.length > 1" :word="all ? 'Fewer' : `${others.length - 1} more`" :less="all" @click="all = !all" />
    <p v-if="!facts.count" class="p2-note">Nobody has rated it yet</p>

    <!-- What you type stays until it is saved, also when you close the window in between -->
    <px-window own :open="open" title="Your review" @close="shut">
      <form class="p2-ask-for" @submit.prevent="save">
        <textarea class="p2-field" rows="4" :value="facts.draft" placeholder="What did you think?" aria-label="Your review" @input="act.type($event.target.value)" />
        <p v-if="facts.status === 'failed'" class="p2-note">{{ says }}</p>
        <div class="p2-btns p2-btns-form"><px-button type="submit" wide :word="facts.status === 'saving' ? 'Saving...' : 'Save'" :disabled="facts.status === 'saving'" /></div>
        <button v-if="facts.mine" type="button" class="p2-quiet" @click="remove"><px-icon n="trash" :s="20" />Remove my stars and review</button>
      </form>
    </px-window>
    <px-window own :open="!!about" :title="about ? about.name || 'Somebody' : ''" @close="about = null"><px-pick :options="[{ id: 'remove', name: 'Remove this review', icon: 'trash' }]" @pick="removeFrom" /></px-window>
  </section>
</template>

<script>
import { ask } from '@/interface/kit'
import { starText } from '@/interface/kit/stars'
import PxButton from '../ui/Button.vue'
import PxCover from '../ui/Cover.vue'
import PxIcon from '../ui/Icon.vue'
import PxMore from '../ui/More.vue'
import PxPick from '../ui/Pick.vue'
import PxStars from '../ui/Stars.vue'
import PxWindow from '../ui/Window.vue'
import PxWord from '../ui/Word.vue'
import { day } from '../words'

export default {
  components: { PxButton, PxCover, PxIcon, PxMore, PxPick, PxStars, PxWindow, PxWord },
  props: ['facts', 'act', 'options'],
  // open: the window for your review. It stays open until the server has it. about: the review the admin's menu is about
  data() {
    return { all: false, about: null, open: this.facts.writing }
  },
  computed: {
    others() {
      return this.facts.everyone.filter((one) => !one.you || one.canRemove)
    },
    says() {
      return this.facts.status === 'saving' ? 'Saving...' : 'That did not work'
    }
  },
  methods: {
    day,
    starText,
    write() {
      if (!this.facts.writing) this.act.write()
      this.open = true
    },
    shut() {
      if (this.facts.writing) this.act.write()
      this.open = false
    },
    async save() {
      await this.act.saveReview()
      if (this.facts.status !== 'failed') this.open = false
    },
    async remove() {
      if (!(await ask({ title: 'Remove your stars and review?', yes: this.$strings.ButtonRemove }))) return
      this.open = false
      this.act.remove()
    },
    async removeFrom() {
      const { id } = this.about
      if (!(await ask({ title: 'Remove this review?', yes: this.$strings.ButtonRemove }))) return
      this.about = null
      this.act.removeFrom(id)
    }
  }
}
</script>
