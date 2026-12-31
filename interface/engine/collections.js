import { app } from './app'

// NH source: NH_COL_TEMPLATES (enhancements.js:7486-7505), values ported exactly.
// Collection icon/tint auto-matching by name — entirely client-side, no backend
// needed for this part (only an admin-set explicit override needs one, see
// nhColArt below). English keywords only (NH's own per-language kw extensions
// live in NH_COL_TPL_T, not ported — a nice-to-have, not the core feature).
const KINDS = [
  { name: 'Science Fiction', icon: 'rocket_launch', tint: '#3b5bd9', kw: ['sci-fi', 'science fiction', 'scifi', 'space opera'] },
  { name: 'Fantasy', icon: 'castle', tint: '#7048e8', kw: ['fantasy', 'epic fantasy', 'dragon', 'magic'] },
  { name: 'Mystery & Thriller', icon: 'search', tint: '#d6336c', kw: ['myster', 'thriller', 'detective', 'suspense', 'noir'] },
  { name: 'True Crime', icon: 'local_police', tint: '#a51111', kw: ['true crime', 'crime'] },
  { name: 'Romance', icon: 'favorite', tint: '#e64980', kw: ['romance', 'love story'] },
  { name: 'History', icon: 'account_balance', tint: '#b0855b', kw: ['history', 'histor', 'ancient', 'politic'] },
  { name: 'War & Military', icon: 'military_tech', tint: '#5c6670', kw: ['war', 'military', 'army', 'battle'] },
  { name: 'Science', icon: 'science', tint: '#1098ad', kw: ['science', 'physics', 'biology', 'cosmos', 'nature'] },
  { name: 'Technology & AI', icon: 'smart_toy', tint: '#4263eb', kw: ['technolog', 'artificial intelligence', 'machine learning', 'computer', 'digital', 'robot'] },
  { name: 'Psychology & Self-Help', icon: 'psychology', tint: '#7950f2', kw: ['psycholog', 'self-help', 'self help', 'mindful', 'habit'] },
  { name: 'Health & Medicine', icon: 'medical_services', tint: '#2f9e44', kw: ['health', 'medic', 'fitness', 'wellness', 'nutrition'] },
  { name: 'Business & Money', icon: 'trending_up', tint: '#e8850c', kw: ['business', 'money', 'finance', 'econom', 'startup', 'invest', 'leadership'] },
  { name: 'Biography & Memoir', icon: 'person', tint: '#9c6b3f', kw: ['biograph', 'memoir', 'lives', 'autobiograph'] },
  { name: 'Poetry', icon: 'format_quote', tint: '#ae3ec9', kw: ['poet', 'poem', 'verse'] },
  { name: 'Philosophy & Religion', icon: 'self_improvement', tint: '#5f3dc4', kw: ['philosoph', 'religion', 'spiritual', 'faith', 'theolog'] },
  { name: 'Food & Cooking', icon: 'restaurant', tint: '#e8590c', kw: ['food', 'cook', 'recipe', 'culinary', 'kitchen'] },
  { name: 'Travel & Adventure', icon: 'travel_explore', tint: '#0ca678', kw: ['travel', 'adventure', 'journey', 'explor', 'outdoor'] },
  { name: 'Young Adult', icon: 'auto_stories', tint: '#f06595', kw: ['young adult', 'teen', 'coming of age'] },
  { name: 'Classics & Literature', icon: 'menu_book', tint: '#846358', kw: ['classic', 'literature', 'literary'] },
  { name: "Children's", icon: 'child_care', tint: '#f59f00', kw: ['children', 'kids', 'picture book', 'bedtime'] }
]

// NH source: nhColNorm/nhColMatch (enhancements.js:7655-7683), logic ported exactly
// (word-start-prefix match for 4+ char keywords, whole-word match for shorter ones —
// avoids "war" false-matching "Award Winners").
function plain(s) {
  return ' ' + String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' '
}
function iconForName(name) {
  const n = plain(name)
  for (const t of KINDS) {
    const matched = t.kw.some((k) => {
      const kn = plain(k)
      const body = kn.slice(1, -1)
      return body.length < 4 ? n.indexOf(kn) !== -1 : n.indexOf(' ' + body) !== -1
    })
    if (matched) return { icon: t.icon, color: t.tint }
  }
  let h = 0
  for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) & 0x7fffffff
  const pal = ['#5c5048', '#4a5568', '#5b4a63', '#4a5b52', '#63564a', '#455a64']
  return { icon: 'library_books', color: pal[h % pal.length] }
}

// What the admin picked on the NanoHive server wins over the match by name
export function iconOf(collection) {
  const own = app.store.getters.nhServerFeaturesOn && app.store.state.nhCollectionArt?.[collection.id]
  return own?.icon ? { icon: own.icon, color: own.tint || '#5c5048' } : iconForName(collection.name)
}

/* The icons the admin picked. NH source: nhColArtLoad (enhancements.js:7553-7560).

   Nobody calls this yet, on purpose: today's app never gets them either. Its cards are the ones that should ask, but they
   are made without a parent and can't reach the server, so an admin's icon has never shown. If that is to change, call this
   when the Collections page opens. */
export function fetchIcons() {
  if (app.store.state.nhCollectionArt || !app.store.getters.nhServerFeaturesOn) return
  app.server
    .get('/_nh/collection-art.json')
    .then((answer) => app.store.commit('setNhCollectionArt', answer?.cols && typeof answer.cols === 'object' ? answer.cols : {}))
    .catch(() => app.store.commit('setNhCollectionArt', {}))
}
