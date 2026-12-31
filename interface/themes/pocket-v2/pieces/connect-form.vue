<template>
  <!-- The servers are the save files of a game. For a new one there is a cable to plug in, and it shows what is going on -->
  <div class="p2-files-in">
    <px-cable :state="!facts.online ? 'off' : facts.busy ? 'busy' : facts.error ? 'failed' : 'idle'" :says="!facts.online ? 'No network' : facts.busy ? 'Connecting...' : ''" />
    <p v-if="facts.error && !facts.busy" class="p2-box p2-warn" aria-live="assertive"><b>!</b><span>{{ facts.error }}</span></p>

    <template v-if="facts.step === 'servers'">
      <ol class="p2-slots">
        <li v-for="(one, i) in facts.servers" :key="one.id" :data-entry="one.id" :class="{ on: one.last }">
          <button type="button" class="p2-slot" :disabled="facts.busy" @click="act.connect(one.id)"><i>{{ i + 1 }}</i><span><b>{{ hostOf(one.address) || one.name }}</b><small>{{ one.user }}</small></span><px-icon v-if="one.oldUser || one.oldSignIn" n="warning-diamond" :s="28" /></button>
          <button type="button" class="p2-ib" :disabled="facts.busy" :aria-label="`More about ${hostOf(one.address)}`" @click="more = one.id"><px-icon n="dots" /></button>
          <button type="button" class="p2-ib" :disabled="facts.busy" :aria-label="`Remove ${hostOf(one.address)}`" @click="act.forget(one.id)"><px-icon n="trash" :s="22" /></button>
        </li>
      </ol>
      <div class="p2-btns p2-btns-form"><px-button wide icon="plus" :word="$strings.ButtonAddNewServer" :disabled="facts.busy" @click="act.add()" /></div>
    </template>

    <form v-else novalidate @submit.prevent="go">
      <template v-if="facts.step === 'address'">
        <h2 class="p2-says-what"><button v-if="facts.servers.length" type="button" class="p2-ib" aria-label="Your servers" @click="act.back()"><px-icon n="chevron-left" :s="28" /></button>{{ $strings.LabelServerAddress }}</h2>
        <input class="p2-field" type="url" autocapitalize="off" autocorrect="off" spellcheck="false" :value="facts.address" placeholder="https://abs.example.com" :aria-label="$strings.LabelServerAddress" @input="act.typeAddress($event.target.value)" />
        <h2 class="p2-says-what p2-says-less">LAN address (optional)</h2>
        <input class="p2-field" type="url" autocapitalize="off" autocorrect="off" spellcheck="false" :value="facts.lanAddress" placeholder="http://192.168.1.x:13378" aria-label="LAN address (optional)" @input="act.typeLanAddress($event.target.value)" />
        <p class="p2-hint">Used automatically when your device is on your home network.</p>
        <div class="p2-btns p2-btns-form p2-btns-end"><px-button :word="$strings.ButtonSubmit" :disabled="facts.busy || !facts.online" @click="go" /></div>
        <div class="p2-btns p2-btns-form"><px-button wide line small word="Add Custom Headers" :disabled="facts.busy" @click="act.customHeaders()" /></div>
        <div v-if="facts.canCloudflare" class="p2-btns p2-btns-form"><px-button wide line small icon="cloud" word="Login with Cloudflare" :disabled="facts.busy" @click="act.cloudflare()" /></div>
      </template>

      <template v-else>
        <div class="p2-where">
          <button v-if="facts.servers.length" type="button" class="p2-ib" aria-label="Your servers" :disabled="facts.busy" @click="act.back()"><px-icon n="chevron-left" :s="28" /></button>
          <p><small>Signing in to</small><b>{{ hostOf(facts.address) }}</b></p>
          <px-button v-if="!facts.saved" small line word="Change" :disabled="facts.busy" @click="act.changeAddress()" />
        </div>
        <template v-if="facts.withPassword">
          <input class="p2-field" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="username" :value="facts.user" :placeholder="$strings.LabelUsername" :aria-label="$strings.LabelUsername" @input="act.typeUser($event.target.value)" />
          <input class="p2-field" type="password" autocomplete="current-password" :placeholder="facts.hasPassword ? '........' : $strings.LabelPassword" :aria-label="$strings.LabelPassword" @input="act.typePassword($event.target.value)" />
          <div class="p2-btns p2-btns-form p2-btns-end"><px-button :word="$strings.ButtonSubmit" :disabled="facts.busy || !facts.online" @click="go" /></div>
        </template>
        <div v-if="facts.openId" class="p2-btns p2-btns-form"><px-button wide :line="facts.withPassword" :small="facts.withPassword" :word="facts.openId" :disabled="facts.busy" @click="act.signInOpenId()" /></div>
        <template v-if="facts.saved">
          <h2 class="p2-says-what p2-says-less">LAN address (optional)</h2>
          <div class="p2-own-time p2-lan"><input class="p2-field" type="url" autocapitalize="off" autocorrect="off" spellcheck="false" :value="facts.lanAddress" placeholder="http://192.168.1.x:13378" aria-label="LAN address (optional)" @input="act.typeLanAddress($event.target.value)" /><px-button :word="$strings.ButtonSave" :disabled="facts.busy" @click="act.saveLanAddress()" /></div>
          <button type="button" class="p2-quiet" :disabled="facts.busy" @click="act.forgetThis()"><px-icon n="trash" :s="20" />{{ $strings.ButtonRemove }}</button>
        </template>
      </template>
      <!-- An enter on the keyboard sends the form, and for that it needs a button of this kind -->
      <button type="submit" class="p2-unseen" tabindex="-1" aria-hidden="true" />
    </form>

    <p v-if="!facts.servers.length" class="p2-important" v-html="$strings.MessageAudiobookshelfServerRequired" />

    <px-window own :open="!!one" :title="one ? hostOf(one.address) : ''" @close="more = null">
      <ul v-if="one" class="p2-picks">
        <li><button type="button" class="p2-pick" @click="then(act.change)"><span class="p2-pick-name">Sign in again, or change it</span></button></li>
        <li v-if="one.oldUser"><button type="button" class="p2-pick p2-pick-two" @click="then(act.explainOldUser)"><span class="p2-pick-name">{{ $strings.LabelMoreInfo }}</span><px-icon n="warning-diamond" /><em>{{ $strings.MessageOldServerConnectionWarning }}</em></button></li>
        <li v-if="one.oldSignIn"><button type="button" class="p2-pick p2-pick-two" @click="then(act.explainOldSignIn)"><span class="p2-pick-name">{{ $strings.LabelMoreInfo }}</span><px-icon n="warning-diamond" /><em>{{ $strings.MessageOldServerAuthWarning }}</em></button></li>
      </ul>
    </px-window>
  </div>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxCable from '../ui/Cable.vue'
import PxIcon from '../ui/Icon.vue'
import PxWindow from '../ui/Window.vue'
import { hostOf } from '../words'

export default {
  components: { PxButton, PxCable, PxIcon, PxWindow },
  props: ['facts', 'act', 'options'],
  // more: the server a window is open for
  data: () => ({ more: null }),
  computed: {
    one() {
      return this.facts.servers.find(({ id }) => id === this.more)
    }
  },
  methods: {
    hostOf,
    go() {
      if (this.facts.busy || !this.facts.online) return
      document.activeElement?.blur?.()
      if (this.facts.step === 'address') this.act.next()
      else if (this.facts.withPassword) this.act.signIn()
    },
    then(act) {
      const id = this.more
      this.more = null
      act(id)
    }
  }
}
</script>
