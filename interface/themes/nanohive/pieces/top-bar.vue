<template>
  <div id="nh-appbar-wrapper" class="w-full h-16 bg-primary relative z-20">
    <div id="appbar" class="absolute top-0 left-0 w-full h-full flex items-center px-2">
      <nuxt-link v-show="!facts.back" to="/" class="mr-3">
        <img v-if="!options.colorizeLogo" :src="logo" class="h-9 w-9" />
        <div v-else class="h-9 w-9 nh-logo-mask" :style="{ '--nh-logo-url': `url(${logo})` }" />
      </nuxt-link>
      <a v-if="facts.back" @click="act.goBack()" aria-label="Back" class="rounded-full h-10 w-10 flex items-center justify-center mr-2 cursor-pointer">
        <span class="material-symbols text-3xl text-fg">arrow_back</span>
      </a>
      <div v-if="facts.library">
        <button type="button" aria-label="Show library modal" class="pl-1.5 pr-2.5 py-2 bg-bg bg-opacity-30 rounded-md flex items-center" @click="act.showLibraries()">
          <ui-library-icon :icon="facts.library.icon" :size="4" font-size="base" />
          <p class="text-sm leading-4 ml-2 mt-0.5 max-w-24 truncate">{{ facts.library.name }}</p>
        </button>
      </div>

      <theme-part name="connection" />

      <div class="flex-grow" />

      <theme-part name="downloading" />

      <button type="button" aria-label="Cast" v-show="facts.canCast" class="mx-2 cursor-pointer flex items-center" @click="act.cast()">
        <span class="material-symbols text-2xl leading-none">
          {{ facts.casting ? 'cast_connected' : 'cast' }}
        </span>
      </button>

      <!-- NH source: enhancements.js injectGearButton() — gear icon next to the stats
           link opens the customizations panel. Our appbar has no stats link, so this
           sits next to search instead. -->
      <nuxt-link v-if="facts.signedIn" class="mx-1.5 flex items-center h-10" to="/settings-nanohive" aria-label="Customizations">
        <span class="material-symbols text-2xl leading-none">tune</span>
      </nuxt-link>

      <nuxt-link v-if="facts.signedIn" class="mx-1.5 flex items-center h-10" to="/search" aria-label="Search">
        <span class="material-symbols text-2xl leading-none">search</span>
      </nuxt-link>

      <button type="button" aria-label="Toggle side drawer" class="h-7 mx-1.5" @click="act.openMenu()">
        <span class="material-symbols" style="font-size: 1.75rem">menu</span>
      </button>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true },
    options: { type: Object, required: true }
  },
  computed: {
    logo() {
      return this.facts.logo || '/nh-logo.png'
    }
  }
}
</script>
