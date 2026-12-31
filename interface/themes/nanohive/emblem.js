function seeThrough(hex, a) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex || ''))
  if (!m) return `rgba(224,194,122,${a})`
  return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`
}
// NH source: nhColEmblemBg (enhancements.js:7698-7702), values ported exactly.
export function emblemBg(tint) {
  return `radial-gradient(120% 100% at 88% 6%, ${seeThrough(tint, 0.34)} 0%, ${seeThrough(tint, 0.1)} 42%, rgba(0,0,0,0) 72%), linear-gradient(158deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.03) 42%, rgba(0,0,0,0.24) 100%)`
}
