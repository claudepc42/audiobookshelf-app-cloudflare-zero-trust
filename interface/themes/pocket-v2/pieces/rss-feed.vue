<template>
  <!-- A mast of your own. When it is on, other apps can listen -->
  <px-window :open="facts.open" :title="facts.live ? $strings.HeaderRSSFeedIsOpen : $strings.HeaderOpenRSSFeed" @close="act.close()">
    <div class="p2-mast" :class="{ live: facts.live }"><i /><i /><i /><px-picture :rows="MAST" :u="3" /></div>
    <p class="p2-ask">{{ facts.name }}</p>
    <template v-if="facts.live">
      <button type="button" class="p2-address" @click="act.copy()"><span>{{ facts.address }}</span><px-icon :n="facts.copied ? 'check' : 'copy'" /></button>
      <p class="p2-note">{{ facts.copied ? 'Copied. Now give it to another podcast app' : 'Anyone who has this address can listen' }}</p>
      <dl class="p2-table p2-table-win">
        <dt>{{ $strings.LabelRSSFeedPreventIndexing }}</dt>
        <dd>{{ facts.unlisted ? $strings.ButtonYes : $strings.LabelNo }}</dd>
        <template v-if="facts.owner">
          <dt>{{ $strings.LabelRSSFeedCustomOwnerName }}</dt>
          <dd>{{ facts.owner }}</dd>
        </template>
        <template v-if="facts.email">
          <dt>{{ $strings.LabelRSSFeedCustomOwnerEmail }}</dt>
          <dd>{{ facts.email }}</dd>
        </template>
      </dl>
      <div v-if="facts.admin" class="p2-btns p2-btns-end-of"><px-button wide line :word="facts.busy ? 'One moment...' : $strings.ButtonCloseFeed" :disabled="facts.busy" @click="close" /></div>
    </template>
    <div v-else class="p2-win-top">
      <h2 class="p2-says-what">{{ $strings.LabelRSSFeedSlug }}</h2>
      <input class="p2-field" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" :value="facts.slug" :aria-label="$strings.LabelRSSFeedSlug" @input="act.typeSlug($event.target.value)" />
      <p class="p2-hint">{{ $getString('MessageFeedURLWillBe', [facts.address]) }}</p>
      <ul class="p2-sets"><px-option :one="{ id: 'unlisted', kind: 'switch', name: $strings.LabelPreventIndexing, on: facts.unlisted }" @toggle="act.toggleUnlisted()" /></ul>
      <h2 class="p2-says-what">{{ $strings.LabelRSSFeedCustomOwnerName }}</h2>
      <input class="p2-field" type="text" :value="facts.owner" :aria-label="$strings.LabelRSSFeedCustomOwnerName" @input="act.typeOwner($event.target.value)" />
      <h2 class="p2-says-what">{{ $strings.LabelRSSFeedCustomOwnerEmail }}</h2>
      <input class="p2-field" type="email" :value="facts.email" :aria-label="$strings.LabelRSSFeedCustomOwnerEmail" @input="act.typeEmail($event.target.value)" />
      <p v-if="facts.insecure" class="p2-hint p2-dark">{{ $strings.NoteRSSFeedPodcastAppsHttps }}</p>
      <p v-if="facts.undated" class="p2-hint p2-dark">{{ $strings.NoteRSSFeedPodcastAppsPubDate }}</p>
      <div v-if="facts.admin" class="p2-btns p2-btns-form"><px-button wide :word="$strings.ButtonOpenFeed" @click="act.openFeed()" /></div>
    </div>
  </px-window>
</template>

<script>
import { ask } from '@/interface/kit'
import { MAST } from '../pictures'
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxOption from '../ui/Option.vue'
import PxPicture from '../ui/Picture.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxButton, PxIcon, PxOption, PxPicture, PxWindow },
  props: ['facts', 'act', 'options'],
  data: () => ({ MAST }),
  methods: {
    async close() {
      if (await ask({ title: 'Close this feed?', yes: this.$strings.ButtonCloseFeed })) this.act.closeFeed()
    }
  }
}
</script>
