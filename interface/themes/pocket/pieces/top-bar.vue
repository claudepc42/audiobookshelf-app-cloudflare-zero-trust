<template>
  <header class="pk-top">
    <div class="pk-leds"><theme-part name="connection" /><span class="pk-grow" /><theme-part name="downloading" /></div>
    <div class="pk-bar">
      <button v-if="facts.back" type="button" class="pk-ib" aria-label="Back" @click="act.goBack()"><px-icon n="chevron-left" :s="28" /></button>
      <button v-else type="button" class="pk-ib" aria-label="Home" @click="act.goHome()"><img v-if="facts.logo" class="pk-logo" :src="facts.logo" alt="" /><px-icon v-else n="headphone" :s="26" /></button>
      <button v-if="facts.library" type="button" class="pk-lib" @click="act.showLibraries()"><span>{{ facts.library.name }}</span><px-icon n="chevron-down" :s="18" /></button>
      <span v-else class="pk-lib"><span>Audiobookshelf</span></span>
      <span class="pk-grow" />
      <button v-if="facts.canCast" type="button" class="pk-ib" :class="{ 'pk-blink': facts.casting }" :aria-label="facts.casting ? 'Stop casting' : 'Cast'" @click="act.cast()"><px-icon n="cast" /></button>
      <button v-if="facts.signedIn && !facts.back" type="button" class="pk-ib" aria-label="Customize" @click="act.customize()"><px-icon n="sliders" /></button>
      <button v-if="facts.signedIn" type="button" class="pk-ib" aria-label="Search" @click="act.search()"><px-icon n="search" /></button>
      <button type="button" class="pk-ib" aria-label="Menu" @click="act.openMenu()"><px-icon n="menu" /></button>
    </div>
  </header>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
