// The four greens as a canvas needs them, or whatever they are where this is a guest. 0 is see-through
export function inks(el) {
  const style = getComputedStyle(el)
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  return new Uint32Array([
    0,
    ...[0, 1, 2, 3].map((n) => {
      probe.fillStyle = style.getPropertyValue(`--p2-${n}`).trim() || '#000'
      probe.fillRect(0, 0, 1, 1)
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
      return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0
    })
  ])
}
