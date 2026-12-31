<template>
  <px-options :groups="groups" :now="group" @go="go">
    <p v-if="facts.loading" class="p2-note">{{ $strings.MessageLoading }}</p>
    <ul v-else class="p2-sets">
      <px-option v-for="one in shown" :key="one.id" :one="one" @about="about = one.id" @toggle="act.toggle(one.id)" @set="act.set(one.id, $event)" />
      <li v-if="group === 'updates' && facts.hasUpdatesPage" class="p2-set"><px-button wide line icon="external" :word="$strings.ButtonGetUpdatesOnGithub" @click="act.openUpdatesPage()" /></li>
    </ul>
    <template v-if="facts.nanohive" #rail><button type="button" :aria-label="$strings.ButtonNhCustomizations" @click="act.customize()"><px-icon n="sliders" :s="26" /></button></template>
    <template #says>{{ says }}<button v-if="touched && touched.more" type="button" class="p2-link" @click="act.readMore(touched.id)">View More</button></template>
  </px-options>
</template>

<script>
import PxButton from '../ui/Button.vue'
import PxIcon from '../ui/Icon.vue'
import PxOption from '../ui/Option.vue'
import PxOptions from '../ui/Options.vue'

const GROUPS = [
  { id: 'look', name: 'Look', icon: 'eye', says: 'What the app looks like, and what it speaks.' },
  { id: 'playback', name: 'Playing', icon: 'play', says: 'How far it jumps, and how it goes on after a pause.' },
  { id: 'sleep', name: 'Sleep', icon: 'moon', says: 'What happens when you fall asleep.' },
  { id: 'data', name: 'Data', icon: 'cloud', says: 'What may go over mobile data.' },
  { id: 'car', name: 'Car', icon: 'car', says: 'How your books look in Android Auto.' },
  { id: 'updates', name: 'Updates', icon: 'reload', says: 'Whether the app looks for a new version of itself.' }
]
// For what the app has no explanation of its own
const HELP = {
  interface: 'Another look for the whole app. Three fingers on the screen for two seconds open this list anywhere.',
  launcherIcon: 'The sticker on your home screen.',
  lockOrientation: 'The screen stays the way you hold it right now.',
  hapticFeedback: 'How hard the phone buzzes when you press something.',
  language: 'What the app speaks. Pocket’s own words stay English.',
  jumpBackwards: 'How far the left of the cross takes you back.',
  jumpForward: 'How far the right of the cross takes you ahead.',
  disableAutoRewind: 'After a pause the book goes back a little, so that you find your way in. This switches that off.',
  seekOnMediaControls: 'On the lock screen you can then pull the bar to another place.',
  shakeSensitivity: 'How hard you have to shake the phone.',
  autoSleepStart: 'From this time on the timer starts by itself.',
  autoSleepEnd: 'And until this time.',
  autoSleepLength: 'How long it plays then.',
  autoSleepRewindLength: 'How far back the book goes then.',
  downloadCellular: 'Whether books may be saved over mobile data.',
  streamCellular: 'Whether books may be played over mobile data.',
  carSeriesOrder: 'In which order the car lists the books of a series.',
  updateChecks: 'It looks when it starts, every few days.'
}
const IDLE = 'This one is for other looks. It changes nothing while Pocket is on.'

export default {
  components: { PxButton, PxIcon, PxOption, PxOptions },
  props: ['facts', 'act', 'options'],
  // about: the setting you have touched last, it is explained below
  data: () => ({ group: 'look', about: null }),
  computed: {
    // Only what there is something in. An iPhone has no settings for a car, for example
    groups() {
      return GROUPS.filter(({ id }) => this.facts.settings.some(({ group }) => group === id))
    },
    shown() {
      const all = this.facts.settings.filter(({ group }) => group === this.group)
      // What changes nothing comes last
      return [...all.filter(({ idle }) => !idle), ...all.filter(({ idle }) => idle)]
    },
    touched() {
      return this.shown.find(({ id }) => id === this.about)
    },
    says() {
      const one = this.touched
      if (!one) return GROUPS.find(({ id }) => id === this.group)?.says
      return one.idle ? IDLE : one.help || HELP[one.id]
    }
  },
  methods: {
    go(group) {
      this.group = group
      this.about = null
    }
  }
}
</script>
