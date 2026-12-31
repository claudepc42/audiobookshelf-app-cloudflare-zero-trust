import Vue from 'vue'
import { Dialog as Phone } from '@capacitor/dialog/dist/esm/index.js'
import { app } from './app'

/* Questions with a yes and a no, things to read, and things to type. The app asks them with the phone's own box. A theme can
   draw them instead: with a piece for "question", they wait here until you answer. One at a time, in the order they came. */
const waiting = Vue.observable({ questions: [] })
let drawn = () => false

const ask = (kind, options) => (drawn() ? new Promise((answer) => waiting.questions.push({ kind, options, answer, typed: options.inputText || '' })) : Phone[kind](options))

// What the rest of the app gets when it asks for the phone's plugin, see build.js
export const Dialog = {
  alert: (options) => ask('alert', options),
  confirm: (options) => ask('confirm', options),
  prompt: (options) => ask('prompt', options)
}

// `canDraw` says whether the theme in charge has a piece. When it hasn't any more, the phone asks what is still open
export function watchQuestions(canDraw) {
  drawn = canDraw
  app.store.watch(canDraw, (can) => {
    if (can) return
    waiting.questions.splice(0).forEach(({ kind, options, typed, answer }) => Phone[kind]({ ...options, ...(kind === 'prompt' && { inputText: typed }) }).then(answer))
  })
}

function answer(yes) {
  const { kind, typed, answer: done } = waiting.questions.shift()
  done(kind === 'alert' ? undefined : kind === 'confirm' ? { value: yes } : { value: yes ? typed : '', cancelled: !yes })
}
const now = () => waiting.questions[0]

export default {
  facts: {
    open: () => !!now(),
    kind: () => now()?.kind || 'confirm',
    title: () => now()?.options.title || '',
    text: () => now()?.options.message || '',
    yes: () => now()?.options.okButtonTitle || now()?.options.buttonTitle || app.text('ButtonOk'),
    no: () => now()?.options.cancelButtonTitle || app.text('ButtonCancel'),
    typed: () => now()?.typed || '',
    hint: () => now()?.options.inputPlaceholder || ''
  },
  act: () => ({
    yes: () => answer(true),
    no: () => answer(false),
    type: (text) => (now().typed = text),
    close: () => answer(false)
  })
}
