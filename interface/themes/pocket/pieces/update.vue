<template>
  <div class="pk-box pk-news">
    <p>Version {{ facts.version }} is out!</p>
    <div class="pk-row-of"><button type="button" class="pk-cmd on" @click="act.show()">What's new</button><button type="button" class="pk-cmd" @click="act.later()">Later</button><button type="button" class="pk-cmd" @click="act.skip()">Skip it</button></div>
  </div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
