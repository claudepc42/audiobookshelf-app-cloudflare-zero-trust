import { dotsOf, stamp } from './pen'

/* How somebody gets from one level to the next: a little scene that is played the next time you look. Every figure has its own,
   see `stories` in who/. A story is written down as it happens, one thing after the other:

     *2({ world, him, add, wait, comes, leap, grow, ... }) {
       const cape = add({ rows: CAPE, x: him.x + 50 })      // something lies on the ground ahead
       yield* comes(cape, 9)                                // he walks until it is this close
       grow()                                               // now he has the new level
       yield* wait(1)
     }

   Until grow() he is still what he was before, with everything he had. What he walks up to lies on the ground and comes closer
   with it, and so does the landscape; what comes to him by itself does that while he stands. */

const HEART = ['##.##', '#####', '#####', '.###.', '..#..']
const WOW = ['##', '##', '##', '..', '##']

// Everything a story needs, for one world
export function tell(world, story) {
  const { him } = world
  // What can be seen besides him: { rows or draw, x, y, side }. On the ground unless y says otherwise. front: in front of him, free:
  // doesn't belong to the ground, vx, vy: moves by itself, until: seconds, line: the tone around it, faint: see-through
  const add = (thing) => {
    const one = { y: 0, side: 1, ...thing }
    story.props.push(one)
    return one
  }
  const drop = (one) => (story.props = story.props.filter((other) => other !== one))
  // How he looks: the name of anything he can do
  const pose = (name) => {
    if (story.pose === name) return
    story.pose = name
    story.since = 0
  }

  // each: called with how far it is, 0 to 1, and the seconds since the last time
  function* wait(seconds, each) {
    for (let t = 0; t < seconds; ) {
      const dt = yield
      t += dt
      each?.(Math.min(1, t / seconds), dt)
    }
  }
  // Walks for a while. The ground comes towards him, with everything that lies on it
  const ground = (push) => {
    world.pass(push)
    story.props.forEach((one) => !one.free && (one.x -= push))
  }
  const pace = (speed, dt) => {
    ground(speed * dt)
    him.pace = speed
    him.stride += (speed * dt) / 6.5
  }
  function* walk(seconds, speed = 22) {
    pose('walk')
    yield* wait(seconds, (t, dt) => pace(speed, dt))
    him.pace = 0
  }
  // Until something is this close
  function* comes(one, near, speed = 26) {
    pose('walk')
    while (one.x - him.x > near) pace(Math.min(speed, 8 + (one.x - him.x - near) * 3), yield)
    him.pace = 0
  }
  // Something moves to a place by itself. high: how high it flies on the way there
  function* moves(one, to, seconds, high = 0) {
    const from = { x: one.x, y: one.y }
    yield* wait(seconds, (t, dt) => {
      one.stride = (one.stride || 0) + dt * 9
      one.x = from.x + ((to.x ?? from.x) - from.x) * t
      one.y = from.y + ((to.y ?? from.y) - from.y) * t + Math.sin(t * Math.PI) * high
    })
  }
  // He jumps, and stays in the picture where he was: what he jumps at comes to him
  function* leap(one, seconds = 0.6, high = 18, to = 0) {
    pose('hop')
    const [from, far] = [him.y, one ? one.x - him.x : 0]
    let gone = 0
    him.pace = far / seconds
    yield* wait(seconds, (t, dt) => {
      const y = from + (to - from) * t + Math.sin(t * Math.PI) * high
      him.vy = (y - him.y) / dt
      him.y = y
      ground(far * t - gone)
      gone = far * t
    })
    him.vy = him.pace = 0
    him.y = to
    pose('walk')
  }
  // Gets out of what he has been riding on. That stays where it is, and he is what he was without it
  const leaves = (level, seat, old) => {
    const one = add({ x: him.x, stride: him.stride, ...old })
    world.level = level
    him.y = seat
    return one
  }
  const above = () => him.y + (world.figure.tall || world.figure.high)(world.level) + 3
  function* sign(rows, seconds = 0.7) {
    const one = add({ rows, x: him.x - rows[0].length / 2 + 0.5, y: above(), front: true, free: true, corner: true })
    yield* wait(seconds)
    drop(one)
  }
  const love = (x, y) => {
    add({ rows: HEART, x, y, front: true, free: true, corner: true, until: 1, vy: 13 })
  }
  const puff = (x = him.x, y = him.y + 8, many = 16) => {
    world.burst('smoke', x, y, many, 60, 26, 0.9)
    world.burst('star', x, y, 9, 90, 56, 1)
  }
  // The new level, in a cloud
  const grow = (quiet) => {
    if (!quiet) puff()
    world.level = story.level
    world.friends = world.dog = world.cape = world.car = null
    story.grown = true
  }
  // Back and forth between what it was and what it becomes, faster and faster
  function* flicker(seconds = 1.5) {
    const was = world.level
    pose('walk')
    story.white = true
    yield* wait(seconds, (t) => (world.level = Math.floor((t * 3.4) ** 2) % 2 ? story.level : was))
    story.white = false
    world.level = was
  }
  return { world, him, story, add, drop, pose, wait, walk, comes, moves, leap, leaves, sign, love, puff, grow, flicker, above, random: world.random, WOW, HEART }
}

// If a figure has none for a level
export function* change({ flicker, wait, grow }) {
  yield* wait(0.5)
  yield* flicker(2)
  grow()
  yield* wait(0.4)
}

// What lies or flies around in a story
export function props(to, world, time, front) {
  world.story.props.forEach((one) => {
    if (!!one.front !== front || one.hidden) return
    if (one.draw) return one.draw(to, one, time)
    const wide = one.rows[0].length
    stamp(to, dotsOf(one.rows, Math.round(one.x) - (one.corner ? 0 : Math.floor(wide / 2)), world.row(one.y), one.side), one.line, one.faint)
  })
}
