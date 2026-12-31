<template>
  <div class="p2-page p2-folders">
    <h1>{{ $strings.HeaderLocalFolders }}<button type="button" class="p2-ib" aria-label="What is this for?" @click="act.explain()"><px-icon n="info-box" :s="22" /></button></h1>
    <ul>
      <li v-for="one in facts.folders" :key="one.id" :data-entry="one.id">
        <button type="button" @click="act.open(one.id)"><px-icon n="folder" :s="22" /><b>{{ one.name }}</b><small>{{ one.kind === 'podcast' ? $strings.LabelPodcasts : $strings.LabelBooks }}</small><i class="p2-tip" /></button>
      </li>
    </ul>
    <p v-if="!facts.folders.length" class="p2-note p2-note-big">{{ $strings.MessageNoMediaFolders }}</p>
    <div v-if="facts.canAdd && !facts.restricted" class="p2-folders-new">
      <px-select :name="$strings.LabelSelectMediaType" :choices="[{ id: 'book', name: $strings.LabelBooks }, { id: 'podcast', name: $strings.LabelPodcasts }]" :value="kind" :text="kind ? '' : $strings.LabelSelectMediaType" @pick="kind = $event" />
      <px-button :word="$strings.ButtonNewFolder" @click="act.add(kind)" />
    </div>
    <div v-else-if="facts.canAdd" class="p2-folders-new"><p>{{ $strings.MessageAndroid10Downloads }}</p><px-button :word="$strings.ButtonOverride" @click="act.insist()" /></div>
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxSelect from '../ui/Select.vue'

export default { components: { PxButton, PxIcon, PxSelect }, props: ['facts', 'act', 'options'], data: () => ({ kind: '' }) }
</script>
