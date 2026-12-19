const DEMO_BOXES = { "v-meet": 0, "v-board": 1, "v-decline": 2, "v-recall": 0, "v-invoice": 4, "v-headquarters": 3, "v-flaw": 1, "v-merger": 2 };

export function todayIso(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function loadState(isDemo, today) {
  const config = self.APP_CONFIG;
  if (!isDemo) {
    return { demo: false, cards: {}, doneToday: [], scores: { ...config.BASELINE }, pending: 0 };
  }
  const cards = Object.fromEntries(Object.entries(DEMO_BOXES).map(([id, box]) => [id, { box, due: today }]));
  return {
    demo: true,
    cards,
    doneToday: ["v-invoice"],
    scores: { vocab: 5.4, grammar: 6.5, context: 5.2 },
    pending: 3
  };
}
