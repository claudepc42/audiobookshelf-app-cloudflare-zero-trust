/* A page of an e-book is reckoned from the size of the screen. In a theme's reader it gets the size of the room it is in, see
   .theme-book in loader/frame.css. `room` is { width, height } there, and nothing where the app draws the reader.
   For what has to be told: `fits` runs when the room has changed. */
const CALM = 200

export default {
  data: () => ({ room: null }),
  methods: {
    measureRoom() {
      const around = this.$el.closest('.theme-book')
      const { clientWidth: width, clientHeight: height } = around || {}
      if (!width || !height || (this.room?.width === width && this.room.height === height)) return
      this.room = { width, height }
      this.fits?.()
    }
  },
  mounted() {
    const around = this.$el.closest('.theme-book')
    if (!around) return
    this.measureRoom()
    // Not on every step of something that slides
    this.roomEye = new ResizeObserver(() => {
      clearTimeout(this.roomTimer)
      this.roomTimer = setTimeout(this.measureRoom, CALM)
    })
    this.roomEye.observe(around)
  },
  beforeDestroy() {
    this.roomEye?.disconnect()
    clearTimeout(this.roomTimer)
  }
}
