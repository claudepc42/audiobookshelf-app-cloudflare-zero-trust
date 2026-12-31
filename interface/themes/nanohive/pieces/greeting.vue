<template>
  <div id="nh-welcome" class="px-5 pb-3" style="padding-top: 15px">
    <!-- NH source uses a muted gray (--nh-muted-2) here; whether it
         follows the accent color instead is a user toggle (Nano Hive
         Customizations > Greeting Label Uses Accent Color). -->
    <p class="text-xs tracking-widest" :style="{ color: options.greetingUsesAccent ? 'var(--nh-amber)' : 'var(--nh-muted-2)', textTransform: 'uppercase', letterSpacing: '0.12em' }">{{ line }}</p>
    <h2 class="mt-1 text-2xl font-medium leading-tight" style="font-family: var(--nh-serif); color: var(--nh-text-1)">Welcome back, {{ facts.name }}</h2>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true },
    options: { type: Object, required: true }
  },
  computed: {
    line() {
      const day = new Intl.DateTimeFormat(this.$languageCodes.current, { weekday: 'long' }).format(new Date(this.facts.now))
      const time = this.$strings[{ morning: 'LabelGoodMorning', afternoon: 'LabelGoodAfternoon', evening: 'LabelGoodEvening' }[this.facts.partOfDay]]
      return `${day} · ${time}`
    }
  }
}
</script>
