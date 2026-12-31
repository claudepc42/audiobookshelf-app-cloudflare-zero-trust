<template>
  <div class="fixed top-0 left-0 right-0 layout-wrapper w-full z-50 overflow-hidden pointer-events-none">
    <div class="absolute top-0 left-0 w-full h-full bg-black transition-opacity duration-200" :class="facts.open ? 'bg-opacity-60 pointer-events-auto' : 'bg-opacity-0'" @click="act.close()" />
    <div id="nh-side-drawer" class="absolute top-0 right-0 w-64 h-full bg-bg transform transition-transform py-6 pointer-events-auto" :class="facts.open ? '' : 'translate-x-64'" @click.stop>
      <div class="px-6 mb-4">
        <!-- nh-drawer-greeting: a dedicated hook for theme.css's greeting
             style. It used to be targeted via "#nh-side-drawer .px-6 > p",
             a structural match against the wrapping div's padding class —
             which also matched every nav-item <p> below, since their
             <button>/<nuxt-link> parents carry px-6 too (for their own
             padding, unrelated to this element). That meant the greeting's
             own !important font-size/color silently overrode any styling
             attempted on the nav items, including the text-sm class added
             earlier for the oversized-menu-text fix — which never actually
             took effect because of this. -->
        <p v-if="facts.name" class="text-base nh-drawer-greeting" v-html="$getString('HeaderWelcome', [facts.name])" />
      </div>

      <div class="w-full overflow-y-auto">
        <template v-for="item in facts.entries">
          <button v-if="!item.path" :key="item.name" :tabindex="facts.open ? 0 : -1" class="w-full hover:bg-bg/60 flex items-center py-3 px-6 text-fg-muted" @click="act.go(item.id)">
            <span class="material-symbols fill text-lg">{{ icons[item.id] }}</span>
            <!-- text-sm's actual rem value (0.875rem), reproduced via calc()
                 instead of the class so the dedicated drawer-only font
                 scale setting (Settings > NanoHive UI > Menu Text Size) can
                 apply on top of it — still layers on the app-wide Font Size
                 Scale too, since that one scales the root rem this is
                 based on. -->
            <p class="pl-4" style="font-size: calc(0.875rem * var(--nh-drawer-font-scale, 1))">{{ item.name }}</p>
          </button>
          <nuxt-link v-else :to="item.path" :key="item.name" :tabindex="facts.open ? 0 : -1" class="w-full hover:bg-bg/60 flex items-center py-3 px-6 text-fg" :class="item.here ? 'bg-bg-hover/50' : 'text-fg-muted'">
            <span class="material-symbols fill text-lg">{{ icons[item.id] }}</span>
            <!-- text-sm's actual rem value (0.875rem), reproduced via calc()
                 instead of the class so the dedicated drawer-only font
                 scale setting (Settings > NanoHive UI > Menu Text Size) can
                 apply on top of it — still layers on the app-wide Font Size
                 Scale too, since that one scales the root rem this is
                 based on. -->
            <p class="pl-4" style="font-size: calc(0.875rem * var(--nh-drawer-font-scale, 1))">{{ item.name }}</p>
          </nuxt-link>
        </template>
      </div>
      <div class="absolute bottom-0 left-0 w-full py-6 px-6 text-fg">
        <!-- NH UI Glass Effect Tuner (dev tool) -->
        <button
          class="w-full flex items-center gap-2 rounded-xl mb-4 px-3"
          style="height: 38px; background: rgba(224,194,122,0.10); border: 1px solid rgba(224,194,122,0.25); color: #e0c27a"
          @click="openTuner"
        >
          <span class="material-symbols" style="font-size: 1rem">tune</span>
          <span style="font-size: 0.8rem; font-weight: 600">{{ $strings.ButtonNhGlassTuner }}</span>
        </button>
        <!-- The words open the list of themes, the switch turns all of them off and on again -->
        <div class="mb-4 flex items-center justify-between px-1">
          <button type="button" class="flex items-center gap-0.5" @click="act.openThemes()">
            <span class="text-xs" :class="facts.customThemes ? 'text-fg' : 'text-fg-muted'">{{ $strings.LabelCustomThemes }}</span>
            <span class="material-symbols text-fg-muted" style="font-size: 1rem">chevron_right</span>
          </button>
          <button
            type="button"
            role="switch"
            :aria-checked="String(facts.customThemes)"
            :aria-label="$strings.LabelCustomThemes"
            class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors duration-200 focus:outline-none"
            :class="facts.customThemes ? 'bg-fg/70' : 'bg-fg-muted/30'"
            @click="act.toggleThemes()"
          >
            <span
              class="pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full shadow transition-transform duration-200"
              :class="facts.customThemes ? 'translate-x-[18px] bg-secondary' : 'translate-x-0.5 bg-fg-muted'"
            />
          </button>
        </div>
        <div v-if="connection" class="mb-4 flex items-center justify-center gap-2">
          <!-- connectionLabel: "Cloudflare" only when isSsoAuth confirms the
               actual Cloudflare Access login flow was used; "Custom Headers"
               when headers exist but weren't set via that flow (someone using
               a different reverse-proxy auth scheme via the Custom Headers
               modal); "Server" when nothing's configured at all — as
               opposed to hardcoding "Cloudflare" regardless. -->
          <template v-if="!connection.hasLan">
            <p :class="['text-xs', connection.connected ? 'text-fg/80' : 'text-fg-muted/50']">{{ connectionLabel }} {{ connection.connected ? $strings.LabelConnected : $strings.LabelDisconnected }}</p>
          </template>
          <template v-else>
            <!-- LAN's highlight used to be just "isOnLan" (whichever address
                 was last resolved to try), with no socketConnected check —
                 unlike the other side's condition. That meant if the last
                 resolved address happened to be the LAN one but the
                 connection actually failed, LAN would render fully lit up
                 as if genuinely connected while nothing was connected at
                 all. Both sides now require socketConnected too, so
                 "lit up" always means "actually connected", not just
                 "attempted". -->
            <p :class="['text-xs', !connection.overLan && connection.connected ? 'text-fg/80' : 'text-fg-muted/50']">{{ connectionLabel }}</p>
            <p class="text-xs text-fg-muted/50">|</p>
            <p :class="['text-xs', connection.overLan && connection.connected ? 'text-fg/80' : 'text-fg-muted/50']">LAN</p>
            <!-- With the fix above, "neither lit up" is now the correct and
                 only way both-disconnected renders — but that alone was
                 easy to miss (just two dim labels, no wording change,
                 unlike the singular branch above which spells out
                 "Disconnected"). This makes it explicit here too. -->
            <p v-if="!connection.connected" class="text-xs text-fg-muted/50">(Disconnected)</p>
          </template>
        </div>
        <div class="flex items-center">
          <div class="flex flex-col">
            <p class="text-xs">{{ facts.version }}</p>
            <p class="text-xs text-fg-muted">CF-ZT {{ facts.ourVersion }}</p>
          </div>
          <div class="flex-grow" />
          <div v-if="facts.name" class="flex items-center rounded-lg" style="padding: 6px 10px; border: 1px solid rgba(255,255,255,0.25)" @click="act.disconnect()">
            <p class="text-xs pr-2">{{ $strings.ButtonDisconnect }}</p>
            <i class="material-symbols text-sm -mb-0.5">cloud_off</i>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { extras } from '../extras'

export default {
  props: {
    facts: { type: Object, required: true },
    act: { type: Object, required: true }
  },
  computed: {
    connection() {
      return this.facts.connection
    },
    connectionLabel() {
      return this.$strings[{ cloudflare: 'LabelConnectionCloudflare', headers: 'LabelConnectionCustomHeaders', server: 'LabelConnectionServer' }[this.connection.through]]
    }
  },
  methods: {
    openTuner() {
      this.act.close()
      this.$nextTick(() => (extras.tuner = true))
    }
  },
  created() {
    // NH source: enhancements.js RAIL_ICONS (line 993) has 'bar_chart' for the statistics, where ABS uses 'equalizer'
    this.icons = {
      connect: 'cloud_off',
      home: 'home',
      account: 'person',
      stats: 'bar_chart',
      'local-media': 'folder',
      downloads: 'download',
      settings: 'settings',
      customize: 'tune',
      logs: 'bug_report',
      'web-client': 'language',
      'switch-server': 'login',
      'refresh-login': 'cloud_sync'
    }
  }
}
</script>
