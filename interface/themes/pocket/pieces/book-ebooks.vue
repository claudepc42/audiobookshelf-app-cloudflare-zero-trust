<template>
  <section v-if="facts.files.length">
    <h2 class="pk-h">E-books</h2>
    <ul class="pk-files">
      <li v-for="file in facts.files" :key="file.id" :data-entry="file.id">
        <button type="button" class="pk-link" @click="act.read(file.id)">{{ file.name }}</button>
        <button v-if="facts.canChange" type="button" class="pk-cmd" :class="{ on: file.main }" @click="act.changeMain(file.id)">{{ file.main ? 'Main' : 'Extra' }}</button>
      </li>
    </ul>
  </section>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
