<template>
  <div class="pk-page">
    <p v-if="facts.loading" class="pk-note pk-note-big">Loading...</p>
    <template v-else>
      <div class="pk-sheet"><theme-part name="book-cover" /><div><theme-part name="book-title" /><theme-part name="book-progress" /></div></div>
      <theme-part name="book-warning" />
      <theme-part name="book-actions" />
      <theme-part name="book-text" />
      <theme-part name="ratings" />
      <theme-part name="book-episodes" />
      <h2 class="pk-h">About it</h2>
      <theme-part name="book-facts" />
      <theme-part name="dates" />
      <theme-part name="lookup" />
      <theme-part name="book-chapters" />
      <theme-part name="book-tracks" />
      <theme-part name="book-ebooks" />
      <theme-part name="report" />
    </template>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
