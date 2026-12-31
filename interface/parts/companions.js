const fresh = { level: 1, points: 0, from: 0, to: 250, seconds: 0, books: 0, fresh: false }
const others = [3, 4, 5, 6, 7].map((id) => ({ ...fresh, id }))

export default {
  label: 'Companions',
  what: 'Somebody who goes along while you listen. There are seven, and each grows with the hours you hear and the books you finish while it is with you. Who they are and what they look like at each level is up to the theme.',
  optional: true,
  facts: {
    active: 'number · which one is with you, 1 to 7',
    counting: 'yes/no · it is known how long you have listened. Not before you have signed in once',
    companions: [
      {
        id: 'number · 1 to 7',
        level: 'number · 1 to 5',
        points: 'number · 10 for an hour, 100 for a finished book',
        from: 'number · points this level began with',
        to: 'number? · points the next level begins with. Nothing at the highest',
        seconds: 'seconds · heard together',
        books: 'number · finished together',
        fresh: 'yes/no · it has reached a level you have not seen yet'
      }
    ]
  },
  act: {
    choose: { label: 'Take along', what: 'This one goes along from now on. The others keep what they have', of: 'companions' },
    seen: { label: 'Level seen', what: 'Its new level has been celebrated', of: 'companions', when: (one) => one.fresh }
  },
  states: {
    'at the start': { active: 1, counting: true, companions: [{ ...fresh, id: 1 }, { ...fresh, id: 2 }, ...others] },
    'under way': { active: 1, counting: true, companions: [{ id: 1, level: 3, points: 1480, from: 1000, to: 2500, seconds: 244800, books: 8, fresh: false }, { id: 2, level: 2, points: 420, from: 250, to: 1000, seconds: 79200, books: 2, fresh: false }, ...others] },
    'a new level': { active: 1, counting: true, companions: [{ id: 1, level: 2, points: 260, from: 250, to: 1000, seconds: 57600, books: 1, fresh: true }, { ...fresh, id: 2 }, ...others] },
    'the highest level': { active: 2, counting: true, companions: [{ ...fresh, id: 1 }, { id: 2, level: 5, points: 6120, from: 5000, to: null, seconds: 1195200, books: 28, fresh: false }, ...others] },
    'nobody signed in': { active: 1, counting: false, companions: [{ ...fresh, id: 1 }, { ...fresh, id: 2 }, ...others] }
  }
}
