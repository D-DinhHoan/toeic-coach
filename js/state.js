const DEMO_BOXES = { "v-meet": 0, "v-board": 1, "v-decline": 2, "v-recall": 0, "v-headquarters": 3, "v-flaw": 1, "v-merger": 2 };

export function todayIso(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function loadLocal(kind) {
  try {
    return JSON.parse(localStorage.getItem(`toeic-coach-${kind}`)) || {};
  } catch {
    return {};
  }
}

export function saveLocal(kind, value) {
  localStorage.setItem(`toeic-coach-${kind}`, JSON.stringify(value));
}

export function clearLocal(kind) {
  localStorage.removeItem(`toeic-coach-${kind}`);
}

export function loadState(isDemo, today) {
  const config = self.APP_CONFIG;
  if (!isDemo) {
    return { demo: false, cards: loadLocal("cards"), attempts: loadLocal("attempts"), scores: { ...config.BASELINE } };
  }
  const cards = Object.fromEntries(Object.entries(DEMO_BOXES).map(([id, box]) => [id, { box, due: today, introduced: "2026-12-01" }]));
  cards["v-invoice"] = { box: 4, due: "2027-01-03", introduced: "2026-12-01", lastReview: today };
  const day = 86400000;
  const attempts = {
    "demo1-t-0004": { itemId: "t-0004", part: "translate", ts: Date.now() - 2 * day, device: "phone", answerText: "Cái bảng đã chấp nhận ngân sách cho năm sau.", status: "pending" },
    "demo2-t-0018": { itemId: "t-0018", part: "translate", ts: Date.now() - day, device: "phone", answerText: "Chúng tôi đã không thể gặp hạn chót.", status: "pending" },
    "demo3-t-0035": { itemId: "t-0035", part: "translate", ts: Date.now() - day / 2, device: "phone", answerText: "Bạn nên có vấn đề với thiết bị thì gọi đường dây nóng.", status: "pending" }
  };
  return { demo: true, cards, attempts, scores: { vocab: 5.4, grammar: 6.5, context: 5.2 } };
}
