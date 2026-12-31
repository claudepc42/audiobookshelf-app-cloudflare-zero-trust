<template>
  <px-window :open="facts.open" title="Custom Headers" @close="act.close()">
    <form v-if="facts.adding" class="p2-win-top" @submit.prevent="act.save()">
      <h2 class="p2-says-what">{{ $strings.LabelName }}</h2>
      <input class="p2-field" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" :value="facts.name" placeholder="CF-Access-Client-Id" :aria-label="$strings.LabelName" @input="act.typeName($event.target.value)" />
      <h2 class="p2-says-what">Value</h2>
      <input class="p2-field" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" :value="facts.value" aria-label="Value" @input="act.typeValue($event.target.value)" />
      <p v-if="facts.error" class="p2-warn"><b>!</b><span>{{ facts.error }}</span></p>
      <div class="p2-btns p2-btns-form"><px-button :word="$strings.ButtonSave" @click="act.save()" /><px-button line word="Don’t save" @click="act.stop()" /></div>
      <button type="submit" class="p2-unseen" tabindex="-1" aria-hidden="true" />
    </form>
    <template v-else>
      <ul class="p2-codes">
        <li v-for="one in facts.headers" :key="one.id" :data-entry="one.id">
          <span><b>{{ one.name }}</b><small>{{ one.value }}</small></span>
          <button type="button" class="p2-ib" :aria-label="`${one.shown ? 'Hide' : 'Show'} ${one.name}`" @click="act.reveal(one.id)"><px-icon :n="one.shown ? 'eye-off' : 'eye'" /></button>
          <button type="button" class="p2-ib" :aria-label="`Remove ${one.name}`" @click="remove(one)"><px-icon n="trash" /></button>
        </li>
      </ul>
      <p v-if="!facts.headers.length" class="p2-note p2-note-none"><b>No Custom Headers</b>They go along with everything the app asks your server, such as a key for Cloudflare or a proxy</p>
      <div class="p2-btns p2-btns-end-of"><px-button wide line icon="plus" word="Add Custom Header" @click="act.add()" /></div>
    </template>
  </px-window>
</template>

<script>
import { ask } from '@/interface/kit'
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'

export default {
  components: { PxButton, PxIcon, PxWindow },
  props: ['facts', 'act', 'options'],
  methods: {
    async remove({ id, name }) {
      if (await ask({ title: 'Remove this header?', text: name, yes: this.$strings.ButtonRemove })) this.act.remove(id)
    }
  }
}
</script>
