<template>
  <div class="w-full my-6 px-4">
    <h1 class="text-xl mb-2">{{ $strings.HeaderLibraryAtAGlance }}</h1>
    <div class="flex flex-wrap text-center">
      <div class="flex p-2">
        <div class="px-3">
          <p class="text-3xl font-bold">{{ $formatNumber(facts.books) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelBooks }}</p>
        </div>
      </div>
      <div class="flex p-2">
        <div class="px-3">
          <p class="text-3xl font-bold">{{ $formatNumber(facts.authors) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.ButtonAuthors }}</p>
        </div>
      </div>
      <div class="flex p-2">
        <div class="px-3">
          <p class="text-3xl font-bold">{{ $formatNumber(facts.series) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelSeries }}</p>
        </div>
      </div>
      <div class="flex p-2">
        <div class="px-3">
          <p class="text-3xl font-bold">{{ $formatNumber(facts.genres) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelGenres }}</p>
        </div>
      </div>
      <div class="flex p-2">
        <div class="px-3">
          <p class="text-3xl font-bold">{{ $elapsedPretty(facts.seconds) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelDuration }}</p>
        </div>
      </div>
      <div class="flex p-2">
        <div class="px-3">
          <p class="text-3xl font-bold">{{ $bytesPretty(facts.size) }}</p>
          <p class="text-xs text-fg-muted">{{ $strings.LabelSize }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// NH source: "Library at a glance" (enhancements.js:12723-12759, NH v2.7.x, #33). Just the tiles, not NH's whole
// admin page for library statistics
export default {
  props: {
    facts: { type: Object, required: true }
  }
}
</script>
