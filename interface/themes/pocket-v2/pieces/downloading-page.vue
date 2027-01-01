<template>
  <!-- As when a game saves: don't switch it off -->
  <div class="p2-page">
    <div class="p2-saving">
      <h1 class="p2-total"><b>{{ $strings.HeaderDownloads }} ({{ facts.files.length }})</b></h1>
      <px-cable arriving :state="failed.length && !running.length ? 'failed' : facts.items.length && !waits ? 'busy' : 'idle'" />
      <p v-if="!facts.items.length" class="p2-note p2-note-big">Nothing is on its way</p>
      <template v-else>
        <b>{{ percent }}%</b>
        <!-- All of them lie in the same place, so nothing below moves when one is longer than another -->
        <p class="p2-says-now"><span v-for="(sentence, why) in sentences" :key="why" :class="why === waits ? { 'p2-blink-slow': !waits } : 'p2-not-now'" :aria-hidden="String(why !== waits)">{{ sentence }}</span></p>
      </template>
    </div>
    <section v-for="item in facts.items" :key="item.id" :data-entry="item.id" class="p2-parcel">
      <h2><b>{{ item.title }}</b><span>{{ item.percent }}%</span></h2>
      <px-bar :pct="item.percent" :n="28" />
      <p>{{ item.done }} of {{ count(item.files, 'file') }}</p>
      <ul>
        <li v-for="file in of(item.id)" :key="file.id" :class="{ done: file.done }"><px-icon :n="file.done ? 'check' : file.failed ? 'warning-diamond' : 'file'" :s="20" /><span>{{ file.name }}</span><small>{{ file.failed ? 'FAILED' : file.done ? size(file.size) : `${file.percent}%` }}</small></li>
      </ul>
      <px-more v-if="hidden(item.id)" :less="all" :word="all ? 'Only what moves' : `All ${item.files} files`" @click="all = !all" />
    </section>
  </div>
</template>

<script>
import PxBar from '../ui/Bar.vue'
import PxCable from '../ui/Cable.vue'
import PxIcon from '../ui/Icon.vue'
import PxMore from '../ui/More.vue'
import { count, size } from '../words'

// With more files than this only those that are being fetched, or have failed, are shown
const FEW = 12

export default {
  components: { PxBar, PxCable, PxIcon, PxMore },
  props: ['facts', 'act', 'options'],
  data: () => ({ all: false }),
  computed: {
    percent() {
      const { items } = this.facts
      const files = items.reduce((sum, item) => sum + item.files, 0)
      return files ? Math.round(items.reduce((sum, item) => sum + item.percent * item.files, 0) / files) : 0
    },
    failed() {
      return this.facts.files.filter(({ failed }) => failed)
    },
    running() {
      return this.facts.files.filter(({ done, failed }) => !done && !failed)
    },
    waits() {
      return this.facts.waitingFor || ''
    },
    // While it waits, the same words as in the phone's notification
    sentences() {
      return { '': 'NOW SAVING. DON’T PULL THE CABLE', connection: this.$strings.MessageWaitingForConnection, login: this.$strings.MessageWaitingForCloudflareLoginInApp }
    }
  },
  methods: {
    count,
    size,
    hidden(item) {
      return this.facts.files.filter((file) => file.of === item).length > FEW
    },
    of(item) {
      const files = this.facts.files.filter((file) => file.of === item)
      if (this.all || files.length <= FEW) return files
      return files.filter(({ percent, done, failed }) => failed || (percent > 0 && !done)).slice(0, FEW)
    }
  }
}
</script>
