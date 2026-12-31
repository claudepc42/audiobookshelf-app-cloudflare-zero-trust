// NanoHive's words that aren't in the app's own string files, in the languages its source has them in
const pick = (table, lang) => table[(lang || 'en').split('-')[0].toLowerCase()] || table.en

// The right form for a number. Polish has three ([one, few, many]), English two ([one, many]). NH source: nhRtWord, book-details.js:921-928
export function wordFor(n, forms) {
  if (forms.length === 2) return n === 1 ? forms[0] : forms[1]
  if (n === 1) return forms[0]
  const d = n % 10
  const h = n % 100
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return forms[1]
  return forms[2]
}

// "Rate what you finished" (NH_T_EXTRA rf* keys)
const RATE_FINISHED = {
  en: { title: 'Rate what you finished', rate: 'Rate', sheetTitle: 'Rate this book', openBook: 'Open book page', pickHint: 'Pick a rating' },
  pl: { title: 'Oceń przeczytane', rate: 'Oceń', sheetTitle: 'Oceń tę książkę', openBook: 'Otwórz stronę książki', pickHint: 'Wybierz ocenę' }
}
export const rateFinishedWords = (lang) => pick(RATE_FINISHED, lang)

// The Narrators screen. NH source: enhancements.js PANEL_T, ~line 713/714. It has many more languages in NH_T_EXTRA, but only
// copies them into languages PANEL_T already has (line 756), so English and Polish are all that NanoHive itself ever shows
const NARRATORS = {
  en: { search: 'Filter narrators…', sortBooks: 'Most books', sortName: 'Name', narratorForms: ['Narrator', 'Narrators'], bookForms: ['book', 'books'] },
  pl: { search: 'Filtruj lektorów…', sortBooks: 'Najwięcej książek', sortName: 'Nazwa', narratorForms: ['Lektor', 'Lektorzy', 'Lektorów'], bookForms: ['książka', 'książki', 'książek'] }
}
export const narratorWords = (lang) => pick(NARRATORS, lang)

// Ratings and reviews. NH source: NH_RT_T (book-details.js:915-918), English and Polish are all there is
const RATINGS = {
  en: { ratingWords: ['rating', 'ratings'], reviewWords: ['review', 'reviews'], yourLabel: 'Your rating:', rateHint: 'Click to rate', ph: 'Add a short review (optional)…', save: 'Save', clear: 'Remove', addReview: 'Add a review', editReview: 'Edit review', you: 'you', err: 'Could not save', del: 'remove', anon: 'Anonymous' },
  pl: { ratingWords: ['ocena', 'oceny', 'ocen'], reviewWords: ['recenzja', 'recenzje', 'recenzji'], yourLabel: 'Twoja ocena:', rateHint: 'Kliknij, aby ocenić', ph: 'Dodaj krótką recenzję (opcjonalnie)…', save: 'Zapisz', clear: 'Usuń', addReview: 'Dodaj recenzję', editReview: 'Edytuj recenzję', you: 'ty', err: 'Nie udało się zapisać', del: 'usuń', anon: 'Anonim' }
}
export const ratingWords = (lang) => pick(RATINGS, lang)

// Reporting a problem. NH source: NH_RP_T (book-details.js:737-748)
const REPORT = {
  en: { menu: 'Report a problem', title: 'Report a problem', what: 'What is wrong?', note: 'Anything else the admin should know? (optional)', send: 'Send report', sent: 'Sent. Thanks.', fail: 'Could not send', missing: 'Missing or incomplete content', quality: 'Bad audio quality', play: 'Will not play', wrong: 'Wrong book, cover or metadata', chapters: 'Chapters are wrong', other: 'Something else' },
  pl: { menu: 'Zgłoś problem', title: 'Zgłoś problem', what: 'Co jest nie tak?', note: 'Coś jeszcze, co powinien wiedzieć administrator? (opcjonalnie)', send: 'Wyślij zgłoszenie', sent: 'Wysłano. Dzięki.', fail: 'Nie udało się wysłać', missing: 'Brakująca lub niepełna treść', quality: 'Zła jakość dźwięku', play: 'Nie odtwarza się', wrong: 'Zła książka, okładka lub metadane', chapters: 'Błędne rozdziały', other: 'Coś innego' },
  de: { menu: 'Problem melden', title: 'Problem melden', what: 'Was stimmt nicht?', note: 'Sonst noch etwas für die Administration? (optional)', send: 'Meldung senden', sent: 'Gesendet. Danke.', fail: 'Senden fehlgeschlagen', missing: 'Fehlender oder unvollständiger Inhalt', quality: 'Schlechte Tonqualität', play: 'Spielt nicht ab', wrong: 'Falsches Buch, Cover oder Metadaten', chapters: 'Kapitel stimmen nicht', other: 'Etwas anderes' },
  fr: { menu: 'Signaler un problème', title: 'Signaler un problème', what: 'Quel est le problème ?', note: 'Autre chose à signaler ? (facultatif)', send: 'Envoyer', sent: 'Envoyé. Merci.', fail: 'Envoi impossible', missing: 'Contenu manquant ou incomplet', quality: 'Mauvaise qualité audio', play: 'Ne se lit pas', wrong: 'Mauvais livre, couverture ou métadonnées', chapters: 'Chapitres incorrects', other: 'Autre chose' },
  es: { menu: 'Informar de un problema', title: 'Informar de un problema', what: '¿Qué ocurre?', note: '¿Algo más que deba saber el administrador? (opcional)', send: 'Enviar informe', sent: 'Enviado. Gracias.', fail: 'No se pudo enviar', missing: 'Contenido ausente o incompleto', quality: 'Mala calidad de audio', play: 'No se reproduce', wrong: 'Libro, portada o metadatos incorrectos', chapters: 'Capítulos incorrectos', other: 'Otra cosa' }
}
export const reportWords = (lang) => pick(REPORT, lang)
