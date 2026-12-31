<template>
  <div class="w-full h-full px-4 py-6 overflow-y-auto">
    <p class="text-xs mb-6" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhSettingsIntro }}</p>

    <!-- NH source: panelSearch() (enhancements.js:1332-1348) — a live filter over
         the settings, essential once there are this many. Ported at our own
         section granularity (NH hides whole "cards"; we hide whole labeled
         sections) rather than per-row, and via direct ref/style.display
         manipulation matching NH's real technique instead of forcing this
         through Vue's own reactivity system for a large template refactor. -->
    <div class="relative mb-6">
      <span class="material-symbols absolute" style="left: 10px; top: 50%; transform: translateY(-50%); font-size: 1.1rem; color: var(--nh-muted-2, #8a8075)">search</span>
      <input
        ref="searchInput"
        v-model="panelSearch"
        type="text"
        :placeholder="$strings.LabelNhSearchSettings"
        class="w-full text-sm rounded-lg py-2 pl-8 pr-8"
        style="background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: var(--nh-text-2, #d8cfc2)"
        @input="filterSections"
      />
      <button v-if="panelSearch" type="button" class="absolute" style="right: 8px; top: 50%; transform: translateY(-50%)" @click="clearPanelSearch">
        <span class="material-symbols" style="font-size: 1.1rem; color: var(--nh-muted-2, #8a8075)">close</span>
      </button>
    </div>
    <p v-if="panelSearch && noSectionsMatch" class="text-xs mb-4" style="color: var(--nh-muted-2, #8a8075)">{{ noMatchText }}</p>

    <!-- What only counts for this look. Every theme has a first section of its own, and shares the second one with all others -->
    <p class="text-lg font-semibold mb-4" data-whose style="color: var(--nh-text-2, #d8cfc2)">NanoHive</p>

    <div data-section>
      <!-- Branding & Style -->
      <p class="uppercase text-xs font-semibold mb-3" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhBrandingStyle }}</p>

      <p class="text-sm mb-2" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhAccentColour }}</p>

      <div class="flex flex-wrap gap-2 mb-2">
        <button
          v-for="color in presetColors"
          :key="color"
          type="button"
          class="w-8 h-8 rounded-full shrink-0"
          :style="{ background: color, border: isAccent(color) ? '2px solid #fff' : '2px solid transparent' }"
          @click="updateSetting('accentColor', color)"
        />
        <label class="w-8 h-8 rounded-full shrink-0 flex items-center justify-center cursor-pointer" :style="{ border: !isKnownAccent ? '2px solid #fff' : '2px solid rgba(255,255,255,0.3)' }">
          <input type="color" class="opacity-0 w-0 h-0 absolute" :value="settings.accentColor" @input="updateSetting('accentColor', $event.target.value)" />
          <span class="material-symbols text-base" style="color: var(--nh-text-2, #d8cfc2)">palette</span>
        </label>
      </div>

      <p class="text-sm mb-2 mt-5" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhBaseTheme }}</p>

      <div class="grid grid-cols-3 gap-2 mb-5">
        <button
          v-for="(theme, key) in baseThemes"
          :key="key"
          type="button"
          class="rounded-lg text-xs font-semibold py-3 px-2 text-center"
          :style="{
            background: theme.canvas,
            color: '#f4eee2',
            border: settings.baseTheme === key ? '2px solid var(--nh-amber, #e0c27a)' : '2px solid rgba(255,255,255,0.10)'
          }"
          @click="updateSetting('baseTheme', key)"
        >
          {{ theme.name }}
        </button>
      </div>

      <p class="text-sm mb-2" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhMainFont }}</p>

      <div class="flex flex-wrap gap-2 mb-5">
        <button
          v-for="font in googleFonts"
          :key="font"
          type="button"
          class="px-3 py-1.5 rounded-lg text-sm"
          :style="{
            fontFamily: font,
            color: settings.mainFont === font ? '#fff' : 'var(--nh-muted, #9a9085)',
            background: settings.mainFont === font ? 'rgba(255,255,255,0.10)' : 'transparent',
            border: settings.mainFont === font ? '1px solid var(--nh-amber, #e0c27a)' : '1px solid rgba(255,255,255,0.10)'
          }"
          @click="updateSetting('mainFont', font)"
        >
          {{ font }}
        </button>
      </div>

      <div class="py-3 flex items-center">
        <div class="pr-4 flex-1">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhFontSizeScale }}</p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhFontSizeScaleHelp }}</p>
        </div>
        <ui-text-input type="number" :value="settings.fontScale" step="0.05" min="0.8" max="1.3" style="width: 90px" @input="updateNumberSetting('fontScale', $event, 0.8, 1.3)" />
      </div>

      <div class="py-3 flex items-center">
        <div class="pr-4 flex-1">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhDrawerFontScale }}</p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhDrawerFontScaleHelp }}</p>
        </div>
        <ui-text-input type="number" :value="settings.drawerFontScale" step="0.05" min="0.8" max="1.3" style="width: 90px" @input="updateNumberSetting('drawerFontScale', $event, 0.8, 1.3)" />
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('colorizeLogo', !settings.colorizeLogo)">
          <ui-toggle-switch :value="settings.colorizeLogo" @input="updateSetting('colorizeLogo', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhColorizeLogo }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('finishedBadgeUsesAccent', !settings.finishedBadgeUsesAccent)">
          <ui-toggle-switch :value="settings.finishedBadgeUsesAccent" @input="updateSetting('finishedBadgeUsesAccent', $event)" />
        </div>
        <div class="pl-4">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhFinishedBadgeAccent }}</p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhFinishedBadgeAccentHelp }}</p>
        </div>
      </div>
    </div>

    <div data-section>
      <!-- Home & Carousel -->
      <p class="uppercase text-xs font-semibold mb-3 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhHomeCarousel }}</p>

      <div class="py-3 flex items-center">
        <p class="pr-4 flex-1" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhCarouselTiming }}</p>
        <ui-text-input type="number" :value="settings.carouselTiming" min="0" max="60" style="width: 90px" @input="updateNumberSetting('carouselTiming', $event, 0, 60)" />
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('greetingUsesAccent', !settings.greetingUsesAccent)">
          <ui-toggle-switch :value="settings.greetingUsesAccent" @input="updateSetting('greetingUsesAccent', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhGreetingAccent }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('customSeriesCards', !settings.customSeriesCards)">
          <ui-toggle-switch :value="settings.customSeriesCards" @input="updateSetting('customSeriesCards', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhStackedSeriesCovers }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('cinematicBg', !settings.cinematicBg)">
          <ui-toggle-switch :value="settings.cinematicBg" @input="updateSetting('cinematicBg', $event)" />
        </div>
        <div class="pl-4">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhCinematicBackground }}</p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhCinematicBackgroundHelp }}</p>
        </div>
      </div>
    </div>

    <!-- What all themes share: first what works everywhere, then what needs a NanoHive server -->
    <p class="text-lg font-semibold mb-4 mt-12 pt-6" data-whose style="color: var(--nh-text-2, #d8cfc2); border-top: 1px solid rgba(255, 255, 255, 0.1)">{{ $strings.HeaderAllThemes }}</p>

    <div data-section>
      <!-- Home & Carousel -->
      <p class="uppercase text-xs font-semibold mb-3" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhHomeCarousel }}</p>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('showCustomRecentSeries', !settings.showCustomRecentSeries)">
          <ui-toggle-switch :value="settings.showCustomRecentSeries" @input="updateSetting('showCustomRecentSeries', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhExpandedRecentSeries }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" :class="{ 'opacity-40 pointer-events-none': isLocked('showHeroCarousel') }" @click="updateSetting('showHeroCarousel', !settings.showHeroCarousel)">
          <ui-toggle-switch :value="settings.showHeroCarousel" @input="updateSetting('showHeroCarousel', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHomeCarousel }}<span v-if="isLocked('showHeroCarousel')" class="text-xs pl-2" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhLockedByAdmin }}</span></p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('autoplaySeries', !settings.autoplaySeries)">
          <ui-toggle-switch :value="settings.autoplaySeries" @input="updateSetting('autoplaySeries', $event)" />
        </div>
        <div class="pl-4">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhAutoplaySeries }}</p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhAutoplaySeriesHelp }}</p>
        </div>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" :class="{ 'opacity-40 pointer-events-none': isLocked('crossLibrarySearch') }" @click="updateSetting('crossLibrarySearch', !settings.crossLibrarySearch)">
          <ui-toggle-switch :value="settings.crossLibrarySearch" @input="updateSetting('crossLibrarySearch', $event)" />
        </div>
        <div class="pl-4">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhCrossLibrarySearch }}<span v-if="isLocked('crossLibrarySearch')" class="text-xs pl-2" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhLockedByAdmin }}</span></p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhCrossLibrarySearchHelp }}</p>
        </div>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('showFinishedBookTools', !settings.showFinishedBookTools)">
          <ui-toggle-switch :value="settings.showFinishedBookTools" @input="updateSetting('showFinishedBookTools', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhFinishedBookTools }}</p>
      </div>

      <div v-if="facts.serverOn" class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('showRateFinished', !settings.showRateFinished)">
          <ui-toggle-switch :value="settings.showRateFinished" @input="updateSetting('showRateFinished', $event)" />
        </div>
        <div class="pl-4">
          <p style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhRateFinishedShelf }}</p>
          <p class="text-xs" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhRateFinishedShelfHelp }}</p>
        </div>
      </div>

      <p class="text-sm mb-2 mt-3" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhContinueReadingShelf }}</p>

      <div class="flex flex-wrap gap-2 mb-3">
        <button
          v-for="mode in continueReadingModes"
          :key="mode.value"
          type="button"
          class="px-3 py-1.5 rounded-lg text-sm"
          :style="{
            color: settings.continueReadingMode === mode.value ? 'var(--nh-amber, #e0c27a)' : 'var(--nh-muted, #9a9085)',
            background: settings.continueReadingMode === mode.value ? 'rgba(224,194,122,0.12)' : 'transparent',
            border: settings.continueReadingMode === mode.value ? '1px solid var(--nh-amber, #e0c27a)' : '1px solid rgba(255,255,255,0.10)'
          }"
          @click="updateSetting('continueReadingMode', mode.value)"
        >
          {{ mode.text }}
        </button>
      </div>

      <div class="py-3 flex items-center">
        <p class="pr-4 flex-1" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhRecentSeriesCount }}</p>
        <ui-text-input type="number" :value="settings.recentSeriesCount" min="1" max="50" style="width: 90px" @input="act.set('recentSeriesCount', $event)" />
      </div>

      <p class="text-xs uppercase mb-2 mt-4" style="color: var(--nh-muted-2, #8a8075); letter-spacing: 0.08em">{{ $strings.HeaderNhReorderHomeShelves }}</p>

      <div v-for="shelf in facts.shelves" :key="shelf.id" class="flex items-center py-1.5">
        <p class="flex-1" style="color: var(--nh-text-2, #d8cfc2)">{{ shelf.name }}</p>
        <button type="button" class="w-8 h-8 flex items-center justify-center" :disabled="shelf.first" :style="{ opacity: shelf.first ? 0.3 : 1 }" @click="act.shelfUp(shelf.id)">
          <span class="material-symbols text-xl" style="color: var(--nh-text-2, #d8cfc2)">arrow_upward</span>
        </button>
        <button type="button" class="w-8 h-8 flex items-center justify-center" :disabled="shelf.last" :style="{ opacity: shelf.last ? 0.3 : 1 }" @click="act.shelfDown(shelf.id)">
          <span class="material-symbols text-xl" style="color: var(--nh-text-2, #d8cfc2)">arrow_downward</span>
        </button>
      </div>

      <button v-if="facts.ownOrder" type="button" class="text-xs mb-4 mt-1" style="color: var(--nh-muted, #9a9085)" @click="act.resetOrder">{{ $strings.ButtonNhResetOrder }}</button>

      <p class="text-xs uppercase mb-2 mt-4" style="color: var(--nh-muted-2, #8a8075); letter-spacing: 0.08em">{{ $strings.HeaderNhHideHomeShelves }}</p>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideHomeRecentlyAdded', !settings.hideHomeRecentlyAdded)">
          <ui-toggle-switch :value="settings.hideHomeRecentlyAdded" @input="updateSetting('hideHomeRecentlyAdded', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRecentlyAdded }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideHomeRecentSeries', !settings.hideHomeRecentSeries)">
          <ui-toggle-switch :value="settings.hideHomeRecentSeries" @input="updateSetting('hideHomeRecentSeries', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRecentSeries }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideHomeContinueSeries', !settings.hideHomeContinueSeries)">
          <ui-toggle-switch :value="settings.hideHomeContinueSeries" @input="updateSetting('hideHomeContinueSeries', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideContinueSeries }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideHomeListenAgain', !settings.hideHomeListenAgain)">
          <ui-toggle-switch :value="settings.hideHomeListenAgain" @input="updateSetting('hideHomeListenAgain', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideListenAgain }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideHomeDiscover', !settings.hideHomeDiscover)">
          <ui-toggle-switch :value="settings.hideHomeDiscover" @input="updateSetting('hideHomeDiscover', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideDiscover }}</p>
      </div>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideHomeNewAuthors', !settings.hideHomeNewAuthors)">
          <ui-toggle-switch :value="settings.hideHomeNewAuthors" @input="updateSetting('hideHomeNewAuthors', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideNewAuthors }}</p>
      </div>
    </div>

    <div data-section>
      <!-- Sidebar Menus -->
      <p class="uppercase text-xs font-semibold mb-1 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhSidebarMenus }}</p>
      <p class="text-xs mb-3" style="color: var(--nh-muted-2, #8a8075)">{{ $strings.LabelNhSidebarMenusHelp }}</p>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideRailSeries', !settings.hideRailSeries)">
          <ui-toggle-switch :value="settings.hideRailSeries" @input="updateSetting('hideRailSeries', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRailSeries }}</p>
      </div>
      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideRailCollections', !settings.hideRailCollections)">
          <ui-toggle-switch :value="settings.hideRailCollections" @input="updateSetting('hideRailCollections', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRailCollections }}</p>
      </div>
      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideRailAuthors', !settings.hideRailAuthors)">
          <ui-toggle-switch :value="settings.hideRailAuthors" @input="updateSetting('hideRailAuthors', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRailAuthors }}</p>
      </div>
      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('hideRailNarrators', !settings.hideRailNarrators)">
          <ui-toggle-switch :value="settings.hideRailNarrators" @input="updateSetting('hideRailNarrators', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRailNarrators }}</p>
      </div>
      <div class="flex items-center py-2 mb-6">
        <div class="w-10 flex justify-center" @click="updateSetting('hideRailStats', !settings.hideRailStats)">
          <ui-toggle-switch :value="settings.hideRailStats" @input="updateSetting('hideRailStats', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhHideRailStats }}</p>
      </div>
    </div>

    <div data-section>
      <!-- Book Lookup Sites -->
      <p class="uppercase text-xs font-semibold mb-1 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhBookLookupSites }}</p>
      <p class="text-xs mb-3" style="color: var(--nh-muted-2, #8a8075)">{{ $strings.LabelNhBookLookupSitesHelp }}</p>
      <div class="flex flex-wrap gap-2 mb-6">
        <button
          v-for="site in facts.sites"
          :key="site.id"
          type="button"
          class="px-3 py-1.5 rounded-lg text-sm"
          :style="{
            color: site.on ? 'var(--nh-amber, #e0c27a)' : 'var(--nh-muted, #9a9085)',
            background: site.on ? 'rgba(224,194,122,0.12)' : 'transparent',
            border: site.on ? '1px solid var(--nh-amber, #e0c27a)' : '1px solid rgba(255,255,255,0.10)'
          }"
          @click="act.toggleSite(site.id)"
        >
          {{ site.name }}
        </button>
      </div>
      <button v-if="facts.ownSites" type="button" class="text-xs mb-4 -mt-4" style="color: var(--nh-muted, #9a9085)" @click="act.resetSites">{{ $strings.ButtonNhResetLanguageDefault }}</button>
    </div>

    <div data-section>
      <!-- Branding & Style -->
      <p class="uppercase text-xs font-semibold mb-3 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhBrandingStyle }}</p>

      <div class="py-3 flex items-center">
        <p class="pr-4 flex-1" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhCustomLogo }}</p>
      </div>

      <div class="flex items-center gap-2 mb-3">
        <ui-text-input :value="facts.logo" :placeholder="$strings.LabelNhLogoPlaceholder" clearable class="flex-1" @input="act.setLogo" />
        <!-- Admins: uploads go through the same admin-gated NH DAV path as series
             covers/avatars, so it becomes the server's shared logo for everyone.
             Everyone else: the picked image is only ever converted to a local data
             URL and saved to this device's own logoUrl — we don't control the NH
             server code, and its logo-write endpoint is admin-only there too, so a
             non-admin's pick can only ever be a this-app-only preference, not
             something written back to the server. Either way, a plain URL is still
             supported by typing/pasting one directly above. -->
        <ui-btn v-if="facts.canPickLogo" small color="bg bg-opacity-50" :padding-x="2" :loading="facts.savingLogo" style="height: 44px; width: 44px" @click="act.pickLogo">
          <span class="material-symbols" style="font-size: 1.2rem">photo_camera</span>
        </ui-btn>
      </div>

      <div v-if="facts.serverOn" class="flex items-center py-2">
        <div class="w-10 flex justify-center" @click="updateSetting('useServerLogo', !settings.useServerLogo)">
          <ui-toggle-switch :value="settings.useServerLogo" @input="updateSetting('useServerLogo', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhUseServerLogo }}<span class="text-xs pl-2" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhUseServerLogoHelp }}</span></p>
      </div>
    </div>

    <div v-if="facts.serverOn" data-section>
      <!-- Community Ratings: from here on it needs a NanoHive server -->
      <p class="uppercase text-xs font-semibold mb-1 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhCommunityRatings }}</p>
      <p class="text-xs mb-3" style="color: var(--nh-muted-2, #8a8075)">{{ $strings.LabelNhCommunityRatingsHelp }}</p>

      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" :class="{ 'opacity-40 pointer-events-none': isLocked('showRatings') }" @click="updateSetting('showRatings', !settings.showRatings)">
          <ui-toggle-switch :value="settings.showRatings" @input="updateSetting('showRatings', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhEnableRatings }}<span v-if="isLocked('showRatings')" class="text-xs pl-2" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhLockedByAdmin }}</span></p>
      </div>
      <div class="flex items-center py-2">
        <div class="w-10 flex justify-center" :class="{ 'opacity-40 pointer-events-none': isLocked('showCardRatings') }" @click="updateSetting('showCardRatings', !settings.showCardRatings)">
          <ui-toggle-switch :value="settings.showCardRatings" @input="updateSetting('showCardRatings', $event)" />
        </div>
        <p class="pl-4" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhCardRatings }}<span v-if="isLocked('showCardRatings')" class="text-xs pl-2" style="color: var(--nh-muted, #9a9085)">{{ $strings.LabelNhLockedByAdmin }}</span></p>
      </div>

      <p class="text-sm mb-2 mt-3" style="color: var(--nh-text-2, #d8cfc2)">{{ $strings.LabelNhRatingPrecision }}</p>
      <div class="flex flex-wrap gap-2 mb-3">
        <button
          v-for="opt in starStepOptions"
          :key="opt.value"
          type="button"
          class="px-3 py-1.5 rounded-lg text-sm"
          :style="{
            color: settings.starStep === opt.value ? 'var(--nh-amber, #e0c27a)' : 'var(--nh-muted, #9a9085)',
            background: settings.starStep === opt.value ? 'rgba(224,194,122,0.12)' : 'transparent',
            border: settings.starStep === opt.value ? '1px solid var(--nh-amber, #e0c27a)' : '1px solid rgba(255,255,255,0.10)'
          }"
          @click="updateSetting('starStep', opt.value)"
        >
          {{ opt.text }}
        </button>
      </div>

      <p v-if="facts.libraries.length > 1" class="text-xs uppercase mb-2 mt-4" style="color: var(--nh-muted-2, #8a8075); letter-spacing: 0.08em">{{ $strings.HeaderNhPerLibraryOverride }}</p>
      <div v-for="lib in facts.libraries" :key="lib.id" class="flex items-center py-1.5">
        <p class="flex-1" style="color: var(--nh-text-2, #d8cfc2)">{{ lib.name }}</p>
        <ui-toggle-switch :value="lib.ratings" @input="act.toggleRatings(lib.id)" />
      </div>
    </div>

    <div id="nh-server-features" data-section>
      <!-- NanoHive server features: whether the features that need a NanoHive server on the other end are shown -->
      <p class="uppercase text-xs font-semibold mb-1 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhServerFeatures }}</p>
      <p class="text-xs mb-3" style="color: var(--nh-muted-2, #8a8075)">{{ $strings.LabelNhServerFeaturesHelp }}</p>
      <div class="flex flex-wrap gap-2 mb-2">
        <button
          v-for="opt in serverModeOptions"
          :key="opt.value"
          type="button"
          class="px-3 py-1.5 rounded-lg text-sm"
          :style="{
            color: settings.nhServerMode === opt.value ? 'var(--nh-amber, #e0c27a)' : 'var(--nh-muted, #9a9085)',
            background: settings.nhServerMode === opt.value ? 'rgba(224,194,122,0.12)' : 'transparent',
            border: settings.nhServerMode === opt.value ? '1px solid var(--nh-amber, #e0c27a)' : '1px solid rgba(255,255,255,0.10)'
          }"
          @click="updateSetting('nhServerMode', opt.value)"
        >
          {{ opt.text }}
        </button>
      </div>
      <p class="text-xs mb-6" style="color: var(--nh-muted, #9a9085)">{{ serverStatusText }}</p>
    </div>

    <!-- Server Defaults — admin only. NH source: nhSrvSave/nhSrvClear/lock toggles
         (enhancements.js:1582-1704). Selective per-group saving (NH's own
         look/home/pages checkboxes) is simplified to save-everything here. Kept
         out of the searchable/filterable section list — an admin-only block
         showing zero rows when a search term doesn't match it would read as a
         bug ("where did Server Defaults go?"), not filtering working correctly. -->
    <template v-if="facts.forEveryone">
      <theme-part name="reports" />

      <p class="uppercase text-xs font-semibold mb-1 mt-8" style="color: var(--nh-amber, #e0c27a); letter-spacing: 0.08em">{{ $strings.HeaderNhServerDefaults }}</p>
      <p class="text-xs mb-3" style="color: var(--nh-muted-2, #8a8075)">{{ $strings.LabelNhServerDefaultsHelp }}</p>
      <div class="flex gap-2 mb-2">
        <ui-btn small color="primary" :loading="facts.savingDefaults" @click="act.saveDefaults">{{ $strings.ButtonNhSaveServerDefault }}</ui-btn>
        <ui-btn small color="bg bg-opacity-50" :loading="facts.savingDefaults" @click="act.clearDefaults">{{ $strings.ButtonNhClearServerDefault }}</ui-btn>
      </div>
      <p v-if="facts.defaults" class="text-xs mb-4" style="color: var(--nh-muted, #9a9085)">{{ DEFAULTS[facts.defaults] && $strings[DEFAULTS[facts.defaults]] }}</p>

      <p class="text-xs uppercase mb-2 mt-4" style="color: var(--nh-muted-2, #8a8075); letter-spacing: 0.08em">{{ $strings.HeaderNhForceOffForEveryone }}</p>
      <div v-for="lock in facts.locks" :key="lock.id" class="flex items-center py-1.5">
        <p class="flex-1" style="color: var(--nh-text-2, #d8cfc2)">{{ lock.name }}</p>
        <ui-toggle-switch :value="lock.on" @input="act.toggleLock(lock.id)" />
      </div>
    </template>
  </div>
</template>

<script>
import { changeOptions } from '@/interface/kit'
import { BASE_THEMES, FONTS, PRESET_COLORS } from '../colors'

const DEFAULTS = { saved: 'MessageNhSaved', 'not saved': 'MessageNhCouldNotSave', cleared: 'MessageNhCleared', 'not cleared': 'MessageNhCouldNotClear' }

// NanoHive's settings: those of its features, which are the same for every theme (facts.settings), and those of its own look (options)
export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true },
    options: { type: Object, required: true }
  },
  data() {
    return {
      DEFAULTS,
      baseThemes: BASE_THEMES,
      googleFonts: FONTS,
      presetColors: PRESET_COLORS,
      continueReadingModes: [
        { value: 'combine', text: this.$strings.LabelNhContinueReadingCombine },
        { value: 'separate', text: this.$strings.LabelNhContinueReadingSeparate },
        { value: 'hidden', text: this.$strings.LabelNhContinueReadingHidden }
      ],
      // NH source: star-step select (enhancements.js:1287-1294) — values/order ported exactly.
      starStepOptions: [
        { value: 1, text: this.$strings.LabelNhStarsFull },
        { value: 0.5, text: this.$strings.LabelNhStarsHalf },
        { value: 0.25, text: this.$strings.LabelNhStarsQuarter }
      ],
      serverModeOptions: [
        { value: 'auto', text: this.$strings.LabelNhServerModeAuto },
        { value: 'show', text: this.$strings.LabelNhServerModeShow },
        { value: 'hide', text: this.$strings.LabelNhServerModeHide }
      ],
      panelSearch: '',
      noSectionsMatch: false
    }
  },
  computed: {
    // Both kinds under their own names, as numbers or yes and no
    settings() {
      const features = this.facts.settings.map(({ id, kind, value, on }) => [id, kind === 'switch' ? on : Number.isFinite(Number(value)) ? Number(value) : value])
      return { ...this.options, ...Object.fromEntries(features) }
    },
    noMatchText() {
      return this.$strings.MessageNhNoSettingsMatch.replace('{0}', () => this.panelSearch)
    },
    isKnownAccent() {
      return this.presetColors.includes((this.settings.accentColor || '').toLowerCase())
    },
    serverStatusText() {
      const { server } = this.facts
      if (server === 'present') return this.$strings.LabelNhServerStatusFound
      if (server === 'absent') return this.$strings.LabelNhServerStatusNotFound
      return this.$strings.LabelNhServerStatusUnknown
    }
  },
  watch: {
    // The toast button opens this page again while it is already showing
    'facts.startAt': 'goToStart'
  },
  methods: {
    isAccent(color) {
      return (this.settings.accentColor || '').toLowerCase() === color.toLowerCase()
    },
    isLocked(id) {
      return this.facts.settings.find((setting) => setting.id === id)?.locked
    },
    updateSetting(key, value) {
      return key in this.options ? changeOptions({ [key]: value }) : this.act.set(key, value)
    },
    // For the number fields: typing "12" on the way to "1.2" must not apply 12 (or write storage) on
    // every keystroke. The value is clamped to the range the label states and saved once typing pauses.
    updateNumberSetting(key, raw, min, max) {
      const n = Number(raw)
      if (raw === '' || !Number.isFinite(n)) return
      clearTimeout(this.numberSettingTimers[key])
      this.numberSettingTimers[key] = setTimeout(() => this.updateSetting(key, Math.min(max, Math.max(min, n))), 600)
    },
    // NH source: panelSearch() (enhancements.js:1334-1348) — direct style.display
    // toggling over a live text match, same technique as NH's own (not routed
    // through Vue reactivity/v-show, which would need every section's visibility
    // as tracked state for what's purely a cosmetic filter).
    filterSections() {
      const q = this.panelSearch.trim().toLowerCase()
      let shown = 0
      this.$el.querySelectorAll('[data-section]').forEach((el) => {
        const hit = !q || el.textContent.toLowerCase().indexOf(q) !== -1
        el.style.display = hit ? '' : 'none'
        if (hit) shown++
      })
      this.noSectionsMatch = !!q && shown === 0
      // A title goes along with the sections below it
      let title = null
      this.$el.querySelectorAll('[data-whose], [data-section]').forEach((el) => {
        if ('whose' in el.dataset) (title = el).style.display = q ? 'none' : ''
        else if (el.style.display !== 'none') title.style.display = ''
      })
    },
    clearPanelSearch() {
      this.panelSearch = ''
      this.filterSections()
      this.$refs.searchInput?.focus()
    },
    // The app-wide font link only ever loads the font in use, so every other button in this picker fell
    // back to the default font until clicked. Load all of them here, so all previews show their real typeface
    preloadFontPreviews() {
      // Regular weight only: a preview just shows the font's name in its own typeface
      const families = this.googleFonts.filter((f) => f.toLowerCase() !== 'spectral').map((f) => `family=${f.replace(/ /g, '+')}`)
      let link = document.getElementById('nh-font-preview-preload')
      if (!link) {
        link = document.createElement('link')
        link.id = 'nh-font-preview-preload'
        link.rel = 'stylesheet'
        document.head.appendChild(link)
      }
      link.href = `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`
    },
    goToStart(part) {
      if (part === 'server') this.$nextTick(() => this.$el.querySelector('#nh-server-features')?.scrollIntoView())
    }
  },
  created() {
    this.numberSettingTimers = {}
  },
  mounted() {
    this.preloadFontPreviews()
    this.goToStart(this.facts.startAt)
  },
  beforeDestroy() {
    Object.values(this.numberSettingTimers).forEach(clearTimeout)
  }
}
</script>
