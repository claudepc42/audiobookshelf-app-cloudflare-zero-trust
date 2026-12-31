// The colors the case comes in. Any other one is fine, too
export const CASES = [
  ['#6654a6', 'Purple'],
  ['#b23a62', 'Berry'],
  ['#c0392b', 'Red'],
  ['#d9a62b', 'Yellow'],
  ['#6f9a3a', 'Green'],
  ['#2a8c93', 'Teal'],
  ['#b9b4a6', 'Gray'],
  ['#3a3a44', 'Black']
]

// Purple, as long as you haven't picked one
export function caseOf(picked) {
  const color = String(picked || '').toLowerCase()
  return /^#[0-9a-f]{6}$/.test(color) ? color : CASES[0][0]
}
