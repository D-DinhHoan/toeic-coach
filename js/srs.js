export const INTERVALS = [1, 2, 4, 7, 15, 30];
export const BACKLOG_LIMIT = 50;

export function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function nextReview(card, correct, today) {
  const box = correct ? Math.min((card?.box ?? 0) + 1, INTERVALS.length - 1) : 0;
  return {
    box,
    due: addDays(today, INTERVALS[box]),
    introduced: card?.introduced ?? today,
    lastReview: today,
    reviews: (card?.reviews ?? 0) + 1,
    lapses: (card?.lapses ?? 0) + (correct ? 0 : 1)
  };
}

export function isDue(card, today) {
  return Boolean(card) && card.due <= today;
}

export function newAllowance(newPerDay, cards, today) {
  const dueCount = Object.values(cards).filter((card) => isDue(card, today)).length;
  if (dueCount > BACKLOG_LIMIT) return 0;
  const introducedToday = Object.values(cards).filter((card) => card.introduced === today).length;
  return Math.max(0, newPerDay - introducedToday);
}

export function buildSession(deck, cards, today, newPerDay) {
  const due = deck.filter((entry) => isDue(cards[entry.id], today));
  const fresh = deck.filter((entry) => !cards[entry.id]).slice(0, newAllowance(newPerDay, cards, today));
  return [...due, ...fresh];
}

export function reviewedToday(deck, cards, today) {
  return deck.filter((entry) => cards[entry.id]?.lastReview === today);
}
