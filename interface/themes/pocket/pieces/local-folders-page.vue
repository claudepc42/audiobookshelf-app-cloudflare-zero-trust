<template>
  <!-- The app draws this screen itself. In here it gets the four greens and the letters of the display -->
  <div class="pk-app pk-app-local-folders-page"><slot /></div>
</template>

<script>
export default { props: ['facts', 'act', 'options'] }
</script>
