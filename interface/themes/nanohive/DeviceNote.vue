<template>
  <modals-modal v-model="show" :width="360" height="unset">
    <div class="w-full bg-primary rounded-lg border border-fg/20 p-5 text-fg">
      <p class="text-lg font-semibold mb-2" style="color: var(--nh-amber, #e0c27a)">Display issue detected</p>
      <p class="text-sm text-fg-muted mb-5">Some visual effects in NanoHive may not display correctly on this device. We recommend turning it off for the best experience.</p>

      <div class="flex items-center justify-between mb-5 px-1">
        <span class="text-sm text-fg">NanoHive</span>
        <button
          type="button"
          aria-label="Switch to stock UI"
          class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200 focus:outline-none bg-fg/70"
          @click="turnOffNhTheme"
        >
          <span class="pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full shadow transition-transform duration-200 translate-x-[18px] bg-secondary" />
        </button>
      </div>

      <button type="button" class="w-full text-center text-sm text-fg-muted py-2" @click="show = false">Keep NanoHive on</button>
    </div>
  </modals-modal>
</template>

<script>
import { pickInterface } from '@/interface/kit'

// Some phones can't show NanoHive's blur. pieces/background.vue finds out, this says so and offers the way out
export default {
  props: {
    value: Boolean
  },
  computed: {
    show: {
      get() {
        return this.value
      },
      set(val) {
        this.$emit('input', val)
      }
    }
  },
  methods: {
    // This only ever offers turning NanoHive off, never on. It closes first: with NanoHive, this note goes too
    async turnOffNhTheme() {
      this.show = false
      await this.$nextTick()
      pickInterface('official')
    }
  }
}
</script>
