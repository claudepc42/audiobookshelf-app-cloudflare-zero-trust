import Vue from 'vue'

// open: the window with the figures and their levels, it is opened from several places. active, level: who goes along at the moment
export const company = Vue.observable({ open: false, active: 1, level: 1 })
