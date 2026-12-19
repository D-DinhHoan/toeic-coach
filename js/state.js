const DEMO_BOXES = { "v-meet": 0, "v-board": 1, "v-decline": 2, "v-recall": 0, "v-headquarters": 3, "v-flaw": 1, "v-merger": 2 };
const LOCAL_KEY = "toeic-coach-cards";

export function todayIso(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function loadLocalCards() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY)) || {};
  } catch {
    return {};
  }
}

export function saveLocalCards(cards) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(cards));
}

export function clearLocalCards() {
  localStorage.removeItem(LOCAL_KEY);
}

export function loadState(isDemo, today) {
  const config = self.APP_CONFIG;
  if (!isDemo) {
    return { demo: false, cards: loadLocalCards(), scores: { ...config.BASELINE }, pending: 0 };
  }
  const cards = Object.fromEntries(Object.entries(DEMO_BOXES).map(([id, box]) => [id, { box, due: today, introduced: "2026-12-01" }]));
  cards["v-invoice"] = { box: 4, due: "2027-01-03", introduced: "2026-12-01", lastReview: today };
  return { demo: true, cards, scores: { vocab: 5.4, grammar: 6.5, context: 5.2 }, pending: 3 };
}
