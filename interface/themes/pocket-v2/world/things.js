// What else there is in the little world. # dark, x a little lighter, o lighter still, : light, everything else is see-through

export const CRATE = ['#############', '#:::::::::::#', '#:#########:#', '#:##ooooo##:#', '#:#o#ooo#o#:#', '#:#oo#o#oo#:#', '#:#ooo#ooo#:#', '#:#oo#o#oo#:#', '#:#o#ooo#o#:#', '#:##ooooo##:#', '#:#########:#', '#:::::::::::#', '#############']

// What is left of something big feet have stepped on
export const FLAT = ['#############', '#:#o#::#o#:o#']

const book = (wide, tone, space) => [`${' '.repeat(space)}${'#'.repeat(wide)}`, `${' '.repeat(space)}#${tone.repeat(3)}:${tone.repeat(wide - 8)}::#`, `${' '.repeat(space)}#${tone.repeat(3)}:${tone.repeat(wide - 8)}::#`, `${' '.repeat(space)}${'#'.repeat(wide)}`]
export const BOOKS = [...book(12, 'o', 7), ...book(18, 'x', 3), ...book(26, 'o', 0)]

// A barrel from the side it rolls on, turned a little further each time
export function barrel(turn) {
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  return Array.from({ length: 12 }, (_, y) =>
    Array.from({ length: 12 }, (__, x) => {
      const [a, b] = [x - 5.5, y - 5.5]
      const far = Math.hypot(a, b)
      if (far > 6.1) return ' '
      if (far > 4.9) return '#'
      const across = a * c + b * s
      return Math.abs(across) < 0.75 ? '#' : Math.abs(Math.abs(across) - 2.9) < 0.6 ? 'x' : 'o'
    }).join('')
  )
}

// A checkpoint: you walk through below. Its lamp goes on when you do
export const GATE = ['       ######       ', '      #oooooo#      ', '####################', '#::##::##::##::##::#', '#::##::##::##::##::#', '###::##::##::##::###', '###::##::##::##::###', '####################', ...Array(19).fill('#o#              #o#')]
export const LAMP = { x: 7, y: 1, wide: 6 }

// A bookmark. The cloth waves, see paint.js
export const PENNANT = ['##', '#:##', '#::::##', '#::::::#', '#::::##', '#:##', '##']
export const POLE = 23

export const PINCERS = ['   #   ', '   #   ', '  ###  ', ' ## ## ', ' #   # ', ' ## ## ']
export const STAR = [' : ', ':::', ' : ']
export const SLEEPY = ['####', '  # ', ' #  ', '####']
export const CROWN = ['#..#..#', '#:.#.:#', '#:::::#']
export const BOARD = ['#            #', ' ############ ', '  :#      :#  ', '  ##      ##  ']

export const DOG = {
  run: [
    ['         ## ', '#       ####', ' #     ##:##', '  ########  ', '  #######   ', '  #######   ', ' ##     ##  ', '#         # '],
    ['         ## ', ' #      ####', ' #     ##:##', '  ########  ', '  #######   ', '  #######   ', '   ## ##    ', '   #   #    ']
  ],
  sit: [['      ##  ', '     #### ', '    ##:###', '     ###  ', '    ####  ', ' # #####  ', '  ##### # ', '  ### # # ']]
}
