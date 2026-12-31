<template>
  <header class="p2-top">
    <div class="p2-leds"><theme-part name="connection" /><span class="p2-grow" /><theme-part name="downloading" /></div>
    <div class="p2-bar">
      <button v-if="facts.back" type="button" class="p2-ib" :aria-label="$strings.ButtonBack" @click="act.goBack()"><px-icon n="chevron-left" :s="28" /></button>
      <button v-else type="button" class="p2-ib" :aria-label="$strings.ButtonHome" @click="act.goHome()"><img v-if="facts.logo" class="p2-logo" :src="facts.logo" alt="" /><px-icon v-else n="headphone" :s="26" /></button>
      <button v-if="facts.library" type="button" class="p2-lib" @click="act.showLibraries()"><span>{{ facts.library.name }}</span><px-icon n="chevron-down" :s="18" /></button>
      <span v-else class="p2-lib"><span>Audiobookshelf</span></span>
      <span class="p2-grow" />
      <button v-if="facts.canCast" type="button" class="p2-ib" :class="{ 'p2-blink': facts.casting }" :aria-label="facts.casting ? 'Stop casting' : 'Cast'" @click="act.cast()"><px-icon n="cast" /></button>
      <button v-if="facts.signedIn && !facts.back" type="button" class="p2-ib" aria-label="Customize" @click="act.customize()"><px-icon n="sliders" /></button>
      <button v-if="facts.signedIn" type="button" class="p2-ib" :aria-label="$strings.ButtonSearch" @click="act.search()"><px-icon n="search" /></button>
      <button type="button" class="p2-ib" aria-label="Menu" @click="act.openMenu()"><px-icon n="menu" /></button>
    </div>
  </header>
</template>

<script>
import PxIcon from '../ui/Icon.vue'

export default { components: { PxIcon }, props: ['facts', 'act', 'options'] }
</script>
