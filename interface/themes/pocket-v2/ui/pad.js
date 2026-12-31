import Vue from 'vue'

/* What a screen wants the buttons in your hand to do while it is there, such as the reader. keys: as for ui/Pad.vue, or nothing, then
   they get you around as always. turn: (way) => what up and down do instead of moving the screen. strip: what stands on the small
   display above the buttons: { cover, title, pct, text, name, do }, without a pct when nobody knows how far it is.
   walk: { up, down, left, right } for a screen that only wants the cross. While something plays, left and right stay with the player.
   low: the screen would rather have the panel down, see Grip.js. away: whether it is down right now. up: what a swipe up on the small
   display does while the panel is up already */
export const pad = Vue.observable({ of: null, keys: null, turn: null, strip: null, walk: null, low: false, away: false, up: null })

// For a piece with `padKeys`, and `padTurn` and `padStrip` if it wants. Whoever came last has the buttons
export const takesPad = {
  watch: {
    padKeys: {
      immediate: true,
      handler(keys) {
        if (keys) Object.assign(pad, { of: this._uid, keys, turn: this.padTurn || null, strip: this.padStrip || null })
        else this.givePad()
      }
    }
  },
  created() {
    if (this.padStrip !== undefined) this.$watch('padStrip', (strip) => pad.of === this._uid && (pad.strip = strip))
  },
  beforeDestroy() {
    this.givePad()
  },
  methods: {
    givePad() {
      if (pad.of === this._uid) Object.assign(pad, { of: null, keys: null, turn: null, strip: null })
    }
  }
}
