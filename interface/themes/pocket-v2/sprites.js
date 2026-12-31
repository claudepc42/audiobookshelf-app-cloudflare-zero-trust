// Little pictures, drawn dot by dot. # is dark, everything else is see-through

export const FLAG = ['##########', '#.##.##..#', '##..#..#.#', '#.##.##..#', '##########', '#.........', '#.........', '#.........', '#.........', '#.........', '#.........', '#.........']
export const STAR = ['.....#.....', '.....#.....', '....###....', '....###....', '###########', '.#########.', '..#######..', '...#####...', '..#######..', '..###.###..', '.##.....##.']

// The places around a figure, so that it can be told from whatever is behind it
export function outline(rows) {
  const wide = [''.padEnd(rows[0].length + 2, '.'), ...rows.map((row) => `.${row}.`), ''.padEnd(rows[0].length + 2, '.')]
  const near = (x, y) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => wide[y + b]?.[x + a] === '#'))
  return wide.map((row, y) => [...row].map((dot, x) => (dot !== '#' && near(x, y) ? '#' : '.')).join(''))
}
