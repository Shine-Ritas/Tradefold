import { stats } from "./data.js";

export function journalDays(events, notes, owners, start, end) {
  const map = new Map();
  function get(date) {
    if (!map.has(date)) map.set(date, { date, events: [], reflections: [] });
    return map.get(date);
  }
  for (const event of events) get(event.date).events.push(event);
  for (const [id, n] of Object.entries(notes)) {
    const [owner, date] = id.split(":");
    if (
      date >= start &&
      date <= end &&
      owners.has(owner) &&
      (n.text?.trim() || n.photos?.length)
    )
      get(date).reflections.push({ owner, ...n });
  }
  return [...map.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((d) => {
      const s = stats(d.events);
      const completed = s.wins + s.loss + s.flat;
      return {
        ...d,
        ...s,
        completed,
        reviewed: d.events.filter((e) => e.final && notes[e.group]?.reviewed)
          .length,
      };
    });
}
