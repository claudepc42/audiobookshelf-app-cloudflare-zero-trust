/* What turns any picture into four shades of green, live. The picture itself stays as it is: nothing is made and nothing is saved.

     pocket-cover   for covers: a little more local contrast, a fixed pattern of dots, gray, and then the four greens
     pocket-tones   only the four greens, for pictures that have their dots already, see ui/Scene.vue */

export const DOTS = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
/* How big one dot is, in points: about one and a half, but always whole pixels of this screen. Anything else shimmers. The fine
   lines between the dots are one pixel wide, see --pk-dot and --pk-line in theme.css. */
const SHARP = window.devicePixelRatio || 1
const PIXELS = Math.max(2, Math.round(1.5 * SHARP - 0.1))
export const DOT = PIXELS / SHARP
export const LINE = 1 / SHARP

/* The dots, on one sheet as wide as the widest cover. It is drawn once, when the theme starts, and all covers share it. Small
   tiles side by side would do too, but they leave fine lines where they meet. */
const SHEET = PIXELS * 4 * Math.ceil((420 * SHARP) / (PIXELS * 4))
function sheet() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SHEET
  const pen = canvas.getContext('2d')
  for (let y = 0; y < SHEET; y += PIXELS) {
    for (let x = 0; x < SHEET; x += PIXELS) {
      const v = DOTS[(y / PIXELS) & 3][(x / PIXELS) & 3] * 17
      pen.fillStyle = `rgb(${v},${v},${v})`
      pen.fillRect(x, y, PIXELS, PIXELS)
    }
  }
  return canvas.toDataURL()
}

// The dots take up 30% of the brightness, so the rest is spread out again
const gray = [0.299, 0.587, 0.114].map((v) => (v * 1.55).toFixed(4)).join(' ') + ' 0 -.29'
const greens = ['.078 .227 .525 .816', '.149 .361 .643 .863', '.118 .243 .361 .627']
const tones = `<feColorMatrix values="${gray} ${gray} ${gray} 0 0 0 1 0"/><feComponentTransfer>${['R', 'G', 'B'].map((c, i) => `<feFunc${c} type="discrete" tableValues="${greens[i]}"/>`).join('')}</feComponentTransfer>`
const filter = (id, what) => `<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB">${what}</filter>`

export const filters = () => `<svg id="pocket-filters" width="0" height="0" style="position:absolute" aria-hidden="true">
${filter('pocket-tones', tones)}
${filter('pocket-cover', `<feGaussianBlur in="SourceGraphic" stdDeviation="7" result="soft"/><feComposite in="SourceGraphic" in2="soft" operator="arithmetic" k2="1.7" k3="-.7" result="sharp"/><feImage href="${sheet()}" x="0" y="0" width="${SHEET / SHARP}" height="${SHEET / SHARP}" result="dots"/><feComposite in="sharp" in2="dots" operator="arithmetic" k2=".7" k3=".3"/>${tones}`)}
</svg>`
