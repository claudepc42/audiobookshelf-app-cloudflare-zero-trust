// What you have heard, as the app sorts it: groups of { name: the day, events }. The same for the latest of it and for all
export const listed = (groups) => groups.flatMap(({ name, events }) => events.map((event, i) => ({ id: `${event.timestamp}-${i}`, day: name, event })))

export const eventFacts = ({ id, day, event }) => ({
  id,
  day,
  when: event.timestamp,
  what: event.name,
  position: event.currentTime,
  times: event.num ? event.num + 1 : 1,
  saved: event.serverSyncAttempted ? !!event.serverSyncSuccess : null,
  listened: event.listenedSeconds ?? null,
  since: event.listenedFrom ?? null
})
