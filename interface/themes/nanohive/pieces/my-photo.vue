<template>
  <div class="flex items-center gap-3 mt-4">
    <img v-if="facts.photo" :src="facts.photo" alt="" class="w-10 h-10 rounded-full object-cover" />
    <ui-btn color="bg bg-opacity-50 flex items-center justify-between gap-2 flex-1 text-base" :loading="facts.saving" @click="act.pick">
      My Photo<span class="material-symbols" style="font-size: 1.1rem">photo_camera</span>
    </ui-btn>
    <button v-if="facts.photo" type="button" class="text-fg-muted" :disabled="facts.saving" @click="act.remove">
      <span class="material-symbols" style="font-size: 1.3rem">close</span>
    </button>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  }
}
</script>
