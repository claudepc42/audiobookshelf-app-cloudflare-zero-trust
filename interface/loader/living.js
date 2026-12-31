import Vue from 'vue'

// There is only one player, and everything that shows it looks at that one. Its component says so when it is made, see borrow.js
export const living = Vue.observable({ parts: {} })
// It is only there while there is something to hear
export const comesAndGoes = (name) => ['player-mini', 'player-full'].includes(name)
