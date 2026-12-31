<template>
  <px-shelf :facts="facts" :act="act" none="bookmark" />
</template>

<script>
import PxShelf from '../ui/Shelf.vue'

export default { components: { PxShelf }, props: ['facts', 'act', 'options'] }
</script>
