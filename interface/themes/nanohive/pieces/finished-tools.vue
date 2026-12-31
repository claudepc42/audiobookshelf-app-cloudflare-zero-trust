<template>
  <div class="w-full my-6">
    <h1 class="text-xl px-4 mb-2">{{ $strings.HeaderFinishedBookTools }}</h1>

    <div v-if="facts.finished.length" class="px-4 mb-4">
      <p class="text-sm text-fg-muted mb-2">{{ $strings.LabelRecentlyFinished }}</p>
      <div v-for="book in facts.finished" :key="book.id" class="flex items-center py-1.5">
        <div class="w-10 h-10 rounded bg-cover bg-center flex-shrink-0 mr-3" :style="{ backgroundImage: `url(${book.cover})` }" />
        <p class="text-sm truncate flex-grow mr-3">{{ book.title }}</p>
        <input type="date" class="nh-fbt-date bg-transparent text-sm text-fg-muted" :value="toDay(book.when)" @change="act.changeDate(book.id, fromDay($event.target.value))" />
      </div>
    </div>

    <div v-if="facts.almost.length" class="px-4">
      <div class="flex items-center justify-between mb-2">
        <p class="text-sm text-fg-muted">{{ $strings.LabelAlmostDone }}</p>
        <!-- Tapping the checkmark to actually finish a book isn't obvious on its
             own — this column label is the whole fix. -->
        <p class="text-xs text-fg-muted">{{ $strings.LabelMarkAsDone }}</p>
      </div>
      <div v-for="book in facts.almost" :key="book.id" class="flex items-center py-1.5">
        <div class="w-10 h-10 rounded bg-cover bg-center flex-shrink-0 mr-3" :style="{ backgroundImage: `url(${book.cover})` }" />
        <p class="text-sm truncate flex-grow mr-3">{{ book.title }}</p>
        <p class="text-xs text-fg-muted mr-3">{{ book.percent }}%</p>
        <button type="button" class="text-success" :aria-label="$strings.ButtonMarkAsFinished" @click="act.finish(book.id)">
          <span class="material-symbols text-2xl">check_circle</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { fromDay, toDay } from '@/interface/kit/days'

export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  methods: { fromDay, toDay }
}
</script>

<style>
.nh-fbt-date {
  border: none;
  outline: none;
}
</style>
