<template>
  <section v-if="facts.files.length">
    <h2 class="p2-h">E-books</h2>
    <ul class="p2-files">
      <li v-for="file in facts.files" :key="file.id" :data-entry="file.id">
        <button type="button" class="p2-link" @click="act.read(file.id)">{{ file.name }}</button>
        <px-button v-if="facts.canChange" small :line="!file.main" :word="file.main ? 'Main' : 'Extra'" :all="['Main', 'Extra']" @click="act.changeMain(file.id)" />
      </li>
    </ul>
  </section>
</template>

<script>
import PxButton from '../ui/Button.vue'

export default { components: { PxButton }, props: ['facts', 'act', 'options'] }
</script>
