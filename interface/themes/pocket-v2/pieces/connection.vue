<template>
  <span class="p2-conn">
    <button type="button" class="p2-led" :class="`p2-led-${light}`" @click="act.explain()"><i />{{ text }}</button>
    <button v-if="facts.cloudflare" type="button" class="p2-led" :class="`p2-led-${shield}`" @click="act.explainCloudflare()"><i />Cloudflare{{ facts.cloudflare === 'expired' ? ' login expired' : '' }}</button>
  </span>
</template>

<script>
export default {
  props: ['facts', 'act', 'options'],
  computed: {
    light() {
      const { network, connecting, connected, metered } = this.facts
      if (network === 'none') return 'bad'
      if (connecting) return 'wait'
      if (!connected) return 'bad'
      return metered || network === 'mobile' ? 'warn' : 'good'
    },
    text() {
      const { network, connecting, connected, overLan } = this.facts
      if (network === 'none') return 'No network'
      if (connecting) return 'Connecting'
      if (!connected) return 'No server'
      if (network === 'mobile') return 'Mobile data'
      return overLan ? 'At home' : 'Online'
    },
    shield() {
      return { ok: 'good', mismatch: 'warn', expired: 'bad' }[this.facts.cloudflare]
    }
  }
}
</script>
