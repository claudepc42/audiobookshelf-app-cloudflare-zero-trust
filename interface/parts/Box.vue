<script>
import { parts } from './index.js'
import { coverLoaded, coverFailed } from '../kit'

/* A plain box for any part, drawn from its entry on the parts list: its name, every fact and a button for every action, with
   a field for what the action needs to know. The placeholder theme is made of these, and it is the last way out when a piece
   of the default theme fails too. */
const clock = (s) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const short = (text) => (text.length > 110 ? `${text.slice(0, 110)}…` : text)
const typeOf = (spec) => spec.split(' · ')[0].replace('?', '')
const isPicture = (spec) => typeof spec === 'string' && /^pictures?$/.test(typeOf(spec))
const written = (type, v) => {
  if (v === null || v === undefined || v === '') return '–'
  if (type === 'id') return String(v).slice(0, 13)
  if (type === 'texts') return v.length ? short(v.join(', ')) : '–'
  if (type === 'seconds') return clock(v)
  if (type === 'percent') return `${v} %`
  if (type === 'yes/no') return v ? 'yes' : 'no'
  if (type === 'time') return new Date(v).toLocaleString()
  return short(String(v))
}
// For "one of a, b or c"
const choices = (type) => type.startsWith('one of ') && type.slice(7).split(/, | or /)

export default {
  // holds: other parts to put into it than those on the parts list
  props: { facts: { type: Object, required: true }, act: { type: Object, required: true }, holds: { type: Array, default: null } },
  // What you typed, by action and entry
  data: () => ({ typed: {} }),
  render(h) {
    const part = parts[this.$options.part]
    const { facts, act } = this
    if ('open' in part.facts && !facts.open) return h()

    const field = (key, name, spec) => {
      const type = typeOf(spec)
      const options = choices(type)
      const change = (e) => this.$set(this.typed, key, e.target.value)
      if (options) return h('select', { key, class: 'plain-field', attrs: { 'aria-label': name }, on: { change } }, options.map((o) => h('option', { attrs: { value: o } }, o)))
      const kind = { number: 'number', time: 'date' }[type] || 'text'
      return h('input', { key, class: 'plain-field', attrs: { type: kind, step: 'any', placeholder: name, 'aria-label': name }, domProps: { value: this.typed[key] || '' }, on: { input: change } })
    }
    const valueOf = (key, spec) => {
      const type = typeOf(spec)
      const typed = this.typed[key]
      if (type === 'number') return typed === undefined || typed === '' ? null : Number(typed)
      if (type === 'time') return typed ? new Date(`${typed}T12:00:00`).getTime() : null
      return typed || (choices(type) ? choices(type)[0] : '')
    }
    const button = (name, entry) => {
      const needs = Object.keys(part.act[name].needs || {})
      const key = (need) => `${name}:${entry ? entry.id : ''}:${need}`
      const press = () => act[name](...(entry ? [entry.id] : []), ...needs.map((need) => valueOf(key(need), part.act[name].needs[need])))
      return h('span', { key: name, class: 'plain-action' }, [...needs.map((need) => field(key(need), need, part.act[name].needs[need])), h('button', { attrs: { type: 'button' }, class: 'plain-button', on: { click: press } }, part.act[name].label)])
    }
    const picture = (key, address) => h('img', { key, class: 'plain-picture', attrs: { alt: '' }, directives: [{ name: 'saved-cover', value: address }], on: { load: coverLoaded, error: coverFailed } })
    const line = (name, type, v) => h('span', { key: name, class: 'plain-fact' }, [h('b', `${name} `), written(type, v)])
    const lines = (specs, values) =>
      Object.keys(specs)
        .filter((name) => !Array.isArray(specs[name]))
        .sort((a, b) => isPicture(specs[b]) - isPicture(specs[a]))
        .flatMap((name) => {
          const spec = specs[name]
          if (typeof spec !== 'string') return [h('span', { key: name, class: 'plain-fact' }, values[name] ? [h('b', `${name}: `), ...lines(spec, values[name])] : [h('b', `${name} `), '–'])]
          if (!isPicture(spec)) return [line(name, typeOf(spec), values[name])]
          const addresses = [].concat(values[name] || []).filter(Boolean)
          return addresses.length ? addresses.map((address, i) => picture(`${name}-${i}-${address}`, address)) : [line(name, 'text', null)]
        })
    const buttons = (list, entry) =>
      Object.keys(part.act)
        .filter((name) => part.act[name].of === list && (!part.act[name].when || (entry ? part.act[name].when(entry, facts) : part.act[name].when(facts))))
        .map((name) => button(name, entry))
    const lists = Object.keys(part.facts).filter((name) => Array.isArray(part.facts[name]))

    return h('div', { class: ['plain-box', `plain-${this.$options.part}`, part.layer && 'plain-popup-box', part.tile && 'plain-tile'] }, [
      h('p', { class: 'plain-title' }, [h('b', part.label), ` ${part.what}`]),
      h('div', { class: 'plain-facts' }, lines(part.facts, facts)),
      h('div', { class: 'plain-buttons' }, buttons(undefined)),
      ...lists.map((name) =>
        h(
          'div',
          { key: name, class: 'plain-list' },
          facts[name].length
            ? facts[name].map((entry, i) => h('div', { key: `${entry.id}-${i}`, class: 'plain-entry', attrs: { 'data-entry': entry.id } }, [h('div', { class: 'plain-facts' }, lines(part.facts[name][0], entry)), h('div', { class: 'plain-buttons' }, buttons(name, entry))]))
            : [h('p', { class: 'plain-none' }, facts.loading ? 'loading' : `no ${name}`)]
        )
      ),
      ...(this.holds || part.holds || []).map((name) => h('theme-part', { key: name, props: { name } })),
      part.frame && h('div', { class: 'plain-content' }, ['outer', 'default'].map((name) => this.$scopedSlots[name]?.()))
    ])
  }
}
</script>

<style>
.plain-box {
  background: #fff;
  color: #000;
  border: 2px dashed #000;
  padding: 6px;
  font: 13px/1.35 system-ui, sans-serif;
  text-align: left;
}
.plain-popup-box {
  position: fixed;
  inset: calc(12px + env(safe-area-inset-top)) 12px calc(12px + env(safe-area-inset-bottom));
  z-index: 70;
  overflow: auto;
}
/* It can come while another one is open */
.plain-popup-box.plain-question {
  z-index: 75;
}
.plain-content {
  position: relative;
  min-height: 60vh;
  margin-top: 6px;
  background: #444;
  color: #fff;
}
/* A card in a grid the app lays out: whatever doesn't fit can be scrolled to */
.plain-tile {
  height: 100%;
  overflow: auto;
  padding: 2px;
  font-size: 11px;
}
.plain-title {
  margin-bottom: 4px;
}
.plain-title b {
  background: #000;
  color: #fff;
  padding: 1px 6px;
}
.plain-entry {
  border: 1px solid #000;
  padding: 6px;
  margin-top: 6px;
  overflow: hidden;
}
.plain-fact {
  margin-right: 10px;
  overflow-wrap: anywhere;
}
.plain-picture {
  float: left;
  width: 64px;
  height: 64px;
  object-fit: cover;
  margin: 0 8px 4px 0;
}
.plain-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  clear: both;
}
.plain-action {
  display: flex;
  gap: 4px;
}
.plain-button,
.plain-field {
  min-height: 44px;
  padding: 0 12px;
  margin-top: 6px;
  background: #ddd;
  color: #000;
  border: 2px outset #999;
}
.plain-field {
  width: 110px;
  background: #fff;
  border-style: inset;
}
</style>
