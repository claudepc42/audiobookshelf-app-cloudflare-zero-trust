<template>
  <div class="p2-page p2-book">
    <p v-if="facts.loading" class="p2-note p2-note-big">{{ $strings.MessageLoading }}</p>
    <template v-else>
      <div class="p2-sheet"><theme-part name="book-cover" /><div><theme-part name="book-title" /><theme-part name="book-progress" /></div></div>
      <theme-part name="book-warning" />
      <theme-part name="book-actions" />
      <theme-part name="book-text" />
      <theme-part name="ratings" />
      <theme-part name="book-episodes" />
      <h2 class="p2-h">About it</h2>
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
