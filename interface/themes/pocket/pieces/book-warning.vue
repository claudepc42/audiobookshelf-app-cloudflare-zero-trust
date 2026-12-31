<template>
  <p class="pk-box pk-warn"><b>!</b><span>{{ text }}</span></p>
</template>

<script>
export default {
  props: ['facts', 'act', 'options'],
  computed: {
    text() {
      const { other, from } = this.facts
      return { server: `This was downloaded from another server: ${from}`, user: 'Somebody else downloaded this. Your progress is not saved on the server.', connection: `This was downloaded over another connection: ${from}` }[other] || from
    }
  }
}
</script>
