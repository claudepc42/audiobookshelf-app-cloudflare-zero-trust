<template>
  <!-- A scanner: you turn it to some words, and it shows which stations it receives -->
  <div class="p2-page">
    <template v-if="!facts.picked">
      <form class="p2-tools" @submit.prevent="act.search()">
        <input class="p2-field" type="search" autocapitalize="off" :disabled="!facts.online" :value="facts.text" placeholder="Words, or a feed" aria-label="Words, or the address of a feed" @input="act.type($event.target.value)" />
        <button type="submit" class="p2-ib" :aria-label="$strings.ButtonSearch" :disabled="!facts.online || facts.busy"><px-icon n="search" /></button>
      </form>
      <div v-if="facts.busy || !facts.hits.length" class="p2-radar" :class="{ busy: facts.busy }">
        <i /><px-picture :rows="DISH" :u="4" />
        <p>{{ !facts.online ? 'No network' : facts.busy ? 'Scanning...' : facts.searched ? 'Nothing on this frequency' : 'Which station?' }}</p>
      </div>
      <ul v-else class="p2-rows">
        <px-line v-for="one in facts.hits" :id="one.id" :key="one.id" :covers="one.cover ? [one.cover] : []" none="radio" :title="one.title" :sub="one.author" :note="[count(one.episodes, 'episode'), ...one.genres.slice(0, 2)].join(', ')" @open="act.pick(one.id)"><template #marks><px-icon n="signal" /><px-icon n="chevron-right" /></template></px-line>
      </ul>
    </template>
    <template v-else>
      <div class="p2-tools"><button type="button" class="p2-lib p2-back" @click="act.back()"><px-icon n="chevron-left" :s="26" /><span>{{ $strings.ButtonBack }}</span></button></div>
      <theme-part name="podcast-form" />
    </template>
  </div>
</template>

<script>
import { DISH } from '../pictures'
import PxIcon from '../ui/Icon.vue'
import PxLine from '../ui/Line.vue'
import PxPicture from '../ui/Picture.vue'
import { count } from '../words'

export default { components: { PxIcon, PxLine, PxPicture }, props: ['facts', 'act', 'options'], data: () => ({ DISH }), methods: { count } }
</script>
