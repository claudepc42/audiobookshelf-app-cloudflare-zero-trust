<template>
  <div v-if="icon || shield" class="flex h-full items-center px-2">
    <!-- Route: a computer with a network cable when the app is talking to the server over the LAN -->
    <svg v-if="icon === 'lan'" class="conn-svg" :class="iconClass" viewBox="0 0 24 24" @click="showAlertDialog">
      <rect x="2.8" y="3.2" width="18.4" height="11.6" rx="1.6" />
      <path d="M12 14.8v2.6c0 1.4 1 2.3 2.3 2.3H16" />
      <rect x="16" y="17.6" width="5.2" height="4.2" rx=".8" />
    </svg>
    <span v-else-if="icon" class="material-symbols text-lg" :class="iconClass" @click="showAlertDialog">{{ icon }}</span>
    <!-- Cloudflare: check = traffic is going through it, X = the Cloudflare login has expired -->
    <svg v-if="shield" class="conn-svg ml-2" :class="shieldClass" viewBox="0 0 24 24" @click="showShieldDialog">
      <path d="M12 2.8 4.8 5.7v5.4c0 4.5 3 8.3 7.2 9.7 4.2-1.4 7.2-5.2 7.2-9.7V5.7z" />
      <path v-if="shield === 'bad'" d="m9.2 9.4 5.6 5.6M14.8 9.4l-5.6 5.6" />
      <path v-else d="m8.6 11.9 2.5 2.5 4.4-4.7" />
    </svg>
  </div>
</template>

<script>
import { Dialog } from '@capacitor/dialog'

export default {
  data() {
    return {
      routeStatus: null, // from the native side: { lanConfigured, usingLan, primaryUsedMsAgo, lanUsedMsAgo }
      routeTimer: null
    }
  },
  computed: {
    user() {
      return this.$store.state.user.user
    },
    socketConnected() {
      return this.$store.state.socketConnected
    },
    networkConnected() {
      return this.$store.state.networkConnected
    },
    networkConnectionType() {
      return this.$store.state.networkConnectionType
    },
    isNetworkUnmetered() {
      return this.$store.state.isNetworkUnmetered
    },
    isCellular() {
      return this.networkConnectionType === 'cellular'
    },
    attemptingConnection() {
      return this.$store.state.attemptingConnection
    },
    cfSessionExpired() {
      return this.$store.state.cfSessionExpired
    },
    usingLan() {
      return !!this.routeStatus?.usingLan
    },
    isCfConnection() {
      return this.$nativeHttp.isCfConnection(this.$store.state.user.serverConnectionConfig)
    },
    // null: no shield. 'ok': requests are going through Cloudflare. 'mismatch': the LAN address is in use
    // but a native request still went through Cloudflare recently (this is what the shield is for).
    // 'bad': the Cloudflare login has expired.
    shield() {
      if (!this.user || !this.isCfConnection) return null
      if (this.cfSessionExpired) return 'bad'
      if (!this.networkConnected || this.attemptingConnection) return null
      const r = this.routeStatus
      if (!r || !r.lanConfigured || !r.usingLan) return 'ok'
      if (r.primaryUsedMsAgo >= 0 && r.primaryUsedMsAgo < 120000) return 'mismatch'
      return null
    },
    shieldClass() {
      if (this.shield === 'bad') return 'text-error'
      if (this.shield === 'mismatch') return 'text-warning'
      return 'text-success'
    },
    icon() {
      if (!this.user && !this.attemptingConnection) return null // hide when not connected to server

      if (this.attemptingConnection) {
        return 'cloud_sync'
      } else if (!this.networkConnected) {
        return 'wifi_off'
      } else if (!this.socketConnected) {
        return 'cloud_off'
      } else if (this.isCellular) {
        return 'signal_cellular_alt'
      } else if (this.usingLan) {
        return 'lan'
      } else {
        return 'cloud_done'
      }
    },
    iconClass() {
      if (!this.networkConnected) return 'text-error'
      else if (!this.socketConnected) return 'text-warning'
      else if (!this.isNetworkUnmetered) return 'text-yellow-400'
      else if (this.isCellular) return 'text-gray-200'
      else return 'text-success'
    }
  },
  methods: {
    async refreshRouteStatus() {
      if (!this.user) return
      try {
        this.routeStatus = await this.$db.getRouteStatus()
      } catch (e) {
        this.routeStatus = null
      }
    },
    showShieldDialog() {
      const msg = this.shield === 'bad' ? this.$strings.MessageCloudflareSessionExpired : this.shield === 'mismatch' ? this.$strings.MessageCloudflareInUseOnLan : this.$strings.MessageCloudflareInUse
      Dialog.alert({
        title: this.$strings.HeaderConnectionStatus,
        message: msg
      })
    },
    showAlertDialog() {
      var msg = ''
      if (this.attemptingConnection) {
        msg = this.$strings.MessageAttemptingServerConnection
      } else if (!this.networkConnected) {
        msg = this.$strings.MessageNoNetworkConnection
      } else if (!this.socketConnected) {
        msg = this.$strings.MessageSocketNotConnected
      } else if (this.isCellular) {
        msg = this.isNetworkUnmetered ? this.$strings.MessageSocketConnectedOverUnmeteredCellular : this.$strings.MessageSocketConnectedOverMeteredCellular
      } else if (this.usingLan) {
        msg = this.$strings.MessageConnectedOverLan
      } else {
        msg = this.isNetworkUnmetered ? this.$strings.MessageSocketConnectedOverUnmeteredWifi : this.$strings.MessageSocketConnectedOverMeteredWifi
      }
      Dialog.alert({
        title: this.$strings.HeaderConnectionStatus,
        message: msg
      })
    }
  },
  mounted() {
    if (this.$platform !== 'android') return
    this.refreshRouteStatus()
    this.routeTimer = setInterval(this.refreshRouteStatus, 4000)
  },
  beforeDestroy() {
    if (this.routeTimer) clearInterval(this.routeTimer)
  }
}
</script>

<style scoped>
.conn-svg {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
