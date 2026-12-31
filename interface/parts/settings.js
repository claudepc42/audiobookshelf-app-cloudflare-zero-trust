// Every setting of the app itself. The same as in borrowed/pages/settings.vue, a check compares the two
const setting = (id, group, name, more) => ({ id, group, name, help: '', more: false, kind: 'switch', value: 'false', valueName: '', on: false, choices: [], choiceNames: [], pictures: [], from: null, to: null, idle: false, ...more })
const on = { value: 'true', on: true }
const choice = (value, choices) => ({ kind: 'choice', value: String(value), valueName: choices[value], choices: Object.keys(choices), choiceNames: Object.values(choices) })
const jumps = { 5: '5 seconds', 10: '10 seconds', 15: '15 seconds', 30: '30 seconds', 60: '1 minute', 120: '2 minutes', 300: '5 minutes' }
const cellular = { ASK: 'Ask', ALWAYS: 'Always', NEVER: 'Never' }
const icons = { default: 'Original', nanohive: 'NanoHive', dark: 'Dark', gold: 'Gold', midnight: 'Midnight' }

const settings = [
  setting('interface', 'look', 'Interface', choice('nanohive', { nanohive: 'NanoHive', official: 'Audiobookshelf', placeholder: 'Placeholder' })),
  setting('theme', 'look', 'Theme', choice('dark', { black: 'Black', dark: 'Dark', light: 'Light' })),
  setting('launcherIcon', 'look', 'App icon', { ...choice('default', icons), pictures: Object.keys(icons).map((id) => `/launcher-icons/${id}.png`) }),
  setting('bookshelfView', 'look', 'Use bookshelf view'),
  setting('lockOrientation', 'look', 'Lock orientation'),
  setting('hapticFeedback', 'look', 'Haptic feedback', choice('LIGHT', { OFF: 'Off', LIGHT: 'Light', MEDIUM: 'Medium', HEAVY: 'Heavy' })),
  setting('language', 'look', 'Language', choice('en-us', { de: 'Deutsch', 'en-us': 'English', fr: 'Français', nl: 'Nederlands', pl: 'Polski', sv: 'Svenska', tr: 'Türkçe', uk: 'Українська' })),
  setting('jumpBackwards', 'playback', 'Jump backwards time', choice(10, jumps)),
  setting('jumpForward', 'playback', 'Jump forwards time', choice(30, jumps)),
  setting('disableAutoRewind', 'playback', 'Disable auto rewind'),
  setting('mp3IndexSeeking', 'playback', 'Enable mp3 index seeking', { help: 'Only for mp3 files in which jumping leads to the wrong place.', more: true }),
  setting('seekOnMediaControls', 'playback', 'Allow position seeking on media notification controls', on),
  setting('disableShakeToReset', 'sleep', 'Disable shake to reset', { help: 'Shaking the phone starts the sleep timer over. This switches that off.' }),
  setting('shakeSensitivity', 'sleep', 'Shake sensitivity', choice('MEDIUM', { VERY_LOW: 'Very low', LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', VERY_HIGH: 'Very high' })),
  setting('disableFadeOut', 'sleep', 'Disable audio fade out', { help: 'In its last minute the timer turns the sound down. This switches that off.' }),
  setting('disableVibrateOnReset', 'sleep', 'Disable vibrate on reset', { help: 'The phone vibrates when the timer starts over. This switches that off.' }),
  setting('almostDoneChime', 'sleep', 'Play a chime when almost finished', { help: 'When there are 30 seconds left.' }),
  setting('autoSleepTimer', 'sleep', 'Auto sleep timer', { ...on, help: 'Between these two times the timer starts by itself.' }),
  setting('autoSleepStart', 'sleep', 'Start time', { kind: 'time', value: '22:00', valueName: '22:00' }),
  setting('autoSleepEnd', 'sleep', 'End time', { kind: 'time', value: '06:00', valueName: '06:00' }),
  setting('autoSleepLength', 'sleep', 'Sleep timer', { kind: 'minutes', value: '15', valueName: '15 min', from: 1, choices: ['5', '10', '15', '30', '45', '60', '90', '0'], choiceNames: ['5 min', '10 min', '15 min', '30 min', '45 min', '60 min', '90 min', 'End of Chapter'] }),
  setting('autoSleepRewind', 'sleep', 'Auto sleep timer auto rewind', { ...on, help: 'After it has stopped by itself, the book goes back a little.' }),
  setting('autoSleepRewindLength', 'sleep', 'Auto rewind time', { kind: 'minutes', value: '5', valueName: '5 min', from: 1, choices: ['5', '10', '15', '30', '45', '60', '90'], choiceNames: ['5 min', '10 min', '15 min', '30 min', '45 min', '60 min', '90 min'] }),
  setting('downloadCellular', 'data', 'Download using Cellular', choice('ASK', cellular)),
  setting('streamCellular', 'data', 'Streaming using Cellular', choice('ALWAYS', cellular)),
  setting('carLimit', 'car', 'Alphabetical drawdown limit', { kind: 'number', value: '100', valueName: '100', from: 30, to: 1000, help: 'With fewer entries than this, the car shows them without the letters first.' }),
  setting('carSeriesOrder', 'car', 'Series books order', choice('ASC', { ASC: 'Ascending', DESC: 'Descending' })),
  setting('updateChecks', 'updates', 'Check for app updates', on)
]
const DEPENDS = { disableShakeToReset: ['shakeSensitivity'], autoSleepTimer: ['autoSleepStart', 'autoSleepEnd', 'autoSleepLength', 'autoSleepRewind', 'autoSleepRewindLength'] }
const without = (...ids) => settings.filter(({ id }) => !ids.includes(id))
const change = (changes) => settings.map((one) => ({ ...one, ...changes[one.id] }))
const off = { value: 'false', on: false }

export default {
  'settings-page': {
    label: 'Settings',
    what: 'The settings of the app itself. Those of NanoHive’s features are a part of their own, see customize.',
    screen: true,
    facts: {
      loading: 'yes/no · until then the settings are only what a new phone would have',
      nanohive: 'yes/no · there are settings of NanoHive’s features as well, on a page of their own',
      hasUpdatesPage: 'yes/no · there is a page with the versions of this app. It belongs to the group updates',
      settings: [
        {
          id: 'id',
          group: 'text · look, playback, sleep, data, car or updates',
          name: 'text · in the language of the app',
          help: 'text · what it does. Can be empty',
          more: 'yes/no · there is a page on the internet about it',
          kind: 'text · switch, choice, minutes, number or time',
          value: 'text · what it is now: true or false, one of the choices, a number, minutes (0 is the end of the chapter), or a time such as 22:00',
          valueName: 'text · the same as the app would say it. Empty for a switch',
          on: 'yes/no · for a switch',
          choices: 'texts · for minutes those the app suggests. Any other number is fine, too',
          choiceNames: 'texts · the same in the language of the app',
          pictures: 'pictures · of the choices, for the icon of the app',
          from: 'number? · the smallest number',
          to: 'number? · the biggest',
          idle: 'yes/no · it changes nothing while this theme is on'
        }
      ]
    },
    act: {
      toggle: { label: 'On or off', what: 'Changes it', of: 'settings', when: (one, facts) => !facts.loading && one.kind === 'switch', or: 'set' },
      set: { label: 'Change', what: 'Takes this choice, number, minutes or time. For a switch: true or false', of: 'settings', needs: { value: 'text' }, when: (one, facts) => !facts.loading && one.kind !== 'switch' },
      explain: { label: 'What is that?', what: 'Says what it does, drawn as "Question". For one of them there is a page with more about it', of: 'settings', when: (one, facts) => !facts.loading && !!one.help, optional: true },
      readMore: { label: 'More about it', what: 'Opens the page about it, in the browser of the phone', of: 'settings', when: (one) => one.more, optional: true },
      openUpdatesPage: { label: 'Get updates on GitHub', what: 'Opens the page with all versions, in the browser of the phone', when: (facts) => !facts.loading && facts.hasUpdatesPage },
      customize: { label: 'NanoHive', what: 'Opens the settings of NanoHive’s features', when: (facts) => facts.nanohive }
    },
    states: {
      usual: { loading: false, nanohive: true, hasUpdatesPage: true, settings },
      'as little as possible': { loading: false, nanohive: true, hasUpdatesPage: true, settings: without('launcherIcon', ...DEPENDS.disableShakeToReset, ...DEPENDS.autoSleepTimer).map((one) => ({ ...one, ...({ disableShakeToReset: on, autoSleepTimer: off }[one.id]) })) },
      'on an iPhone': { loading: false, nanohive: true, hasUpdatesPage: false, settings: without('launcherIcon', 'lockOrientation', 'mp3IndexSeeking', 'disableShakeToReset', 'shakeSensitivity', 'disableVibrateOnReset', 'almostDoneChime', 'autoSleepTimer', ...DEPENDS.autoSleepTimer, 'carLimit', 'carSeriesOrder', 'updateChecks') },
      'some change nothing': { loading: false, nanohive: true, hasUpdatesPage: true, settings: change({ theme: { idle: true }, bookshelfView: { idle: true }, autoSleepLength: { value: '0', valueName: 'End of Chapter' } }) },
      'in the official look': { loading: false, nanohive: false, hasUpdatesPage: true, settings },
      loading: { loading: true, nanohive: true, hasUpdatesPage: true, settings }
    }
  }
}
