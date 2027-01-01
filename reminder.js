export const dayMs = 86400000;

// The first visit starts the clock. Missed intervals never queue extra prompts.
export function reminder(next, now = Date.now(), random = Math.random) {
  if (next > now) return { next, show: false };
  const days = 5 + Math.floor(random() * 6);
  return { next: now + days * dayMs, show: next > 0 };
}
