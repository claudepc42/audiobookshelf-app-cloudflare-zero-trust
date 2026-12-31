export default {
  label: 'Extras',
  what: 'Room on top of everything for what a theme needs for itself, such as a panel for its own settings.',
  optional: true,
  facts: { backSeconds: 'seconds · how far the button to jump back would jump, also while nothing plays' },
  act: {},
  states: { always: { backSeconds: 10 } }
}
