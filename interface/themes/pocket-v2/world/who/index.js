import dinosaur from './dinosaur'
import duck from './duck'
import ghost from './ghost'
import person from './person'
import robot from './robot'
import snail from './snail'
import wizard from './wizard'

/* Who can go along. The levels themselves are counted by the app, see engine/companions.js. Each figure says

     id, name          its number on the parts list. nameAt: (level) => name, when that changes
     levels            what is new at each of its five levels, in words
     icon              a small picture of it, for the list. Only # is drawn
     high              (level) => how far below your finger its feet are when you pick it up. head: how high it is when it
                       sits, tall: with everything it rides on, if that is something else
     home              the landscape of its scenes and of its window, see lands.js
     pace              (world) => [slow, quick]: how many dots it walks in a second, over the ground. slow when it is ahead of its
                       place, until the ground has brought it back, quick when it is behind. The ground itself rolls 11
     draw              (world, time, to) => puts it into the grid, with everything it wears and whoever runs along

   and how it behaves, all of it optional

     meet              (world, side, top, thing) => something high is in the way
     barrel            (world, barrel, until) => a barrel is coming, `until` seconds away
     edge              (world, side, below) => it stands at the edge of something high. Else it hops down
     sees              (world) => from how far away it already notices what is in the way
     solid             false: it goes through everything
     brakes            (world) => whether it is a vehicle: when the book stands still, it rolls back instead of turning round
     fall              (world) => how it falls: pull, most (speed), bounce, from (speed it bounces from), drag, and up: how
                       fast it can be thrown upwards at most
     states            { name: (world, dt) => … }  things only this one does, or does in its own way
     along             (world, dt) => runs all the time: friends, capes, sparks
     stories           { level: function* } how it got to this level, see stories.js
     glides            (world) => the most it falls after a jump, for a cape or wings
     clumsy            up to this level a barrel can knock it over
     bit, thing        draw what only this one leaves behind or makes of things
     sits, rises       seconds on the ground after a fall, and to get up again */
export const FIGURES = [person, duck, robot, dinosaur, snail, ghost, wizard]
export const figureOf = (id) => FIGURES.find((figure) => figure.id === id) || FIGURES[0]
export const nameOf = (id, level) => {
  const figure = figureOf(id)
  return figure.nameAt?.(level) || figure.name
}
