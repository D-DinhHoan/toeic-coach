import { addDays } from "./srs.js";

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
    return { demo: false, cards: loadLocal("cards"), attempts: loadLocal("attempts"), days: loadLocal("days"), exams: loadLocal("exams"), scores: { ...config.BASELINE } };
  }
  const cards = Object.fromEntries(Object.entries(DEMO_BOXES).map(([id, box]) => [id, { box, due: today, introduced: "2026-12-01" }]));
  cards["v-invoice"] = { box: 4, due: "2027-01-03", introduced: "2026-12-01", lastReview: today };
  const day = 86400000;
  const attempts = {
    "demo1-t-0004": { itemId: "t-0004", part: "translate", ts: Date.now() - 2 * day, device: "phone", answerText: "Cái bảng đã chấp nhận ngân sách cho năm sau.", status: "pending" },
    "demo2-t-0018": { itemId: "t-0018", part: "translate", ts: Date.now() - day, device: "phone", answerText: "Chúng tôi đã không thể gặp hạn chót.", status: "pending" },
    "demo3-t-0035": { itemId: "t-0035", part: "translate", ts: Date.now() - day / 2, device: "phone", answerText: "Bạn nên có vấn đề với thiết bị thì gọi đường dây nóng.", status: "pending" }
  };
  const days = {};
  [[1, 12, 8], [2, 30, 0], [3, 0, 0], [4, 25, 8], [5, 18, 0], [6, 40, 16], [7, 0, 0], [8, 0, 0], [9, 22, 8], [10, 35, 8], [11, 9, 0], [12, 28, 8]].forEach(([back, reviewed, drilled]) => {
    if (reviewed) days[addDays(today, -back)] = { reviewed, drilled, drillMissed: drilled ? 2 : 0, cleared: reviewed >= 20 };
  });
  for (const [back, part, correct] of [[1, "part5", true], [2, "part5", false], [4, "part2", true], [6, "part3", true], [9, "part5", true], [10, "part4", false], [12, "part5", true]]) {
    attempts[`demo-${back}-${part}`] = { itemId: "demo", part, ts: new Date(`${addDays(today, -back)}T09:00:00`).getTime(), correct };
  }
  const numbers = Array.from({ length: 100 }, (_, i) => 101 + i);
  const at = new Date(`${addDays(today, -4)}T09:00:00`).getTime();
  const exams = { "x-demo": { source: "sheet", title: "Đề Reading số 1", numbers, answers: numbers.map((n) => (n > 192 ? "-" : n % 5 === 0 ? "B" : "A")).join(""), key: numbers.map((n) => (n % 15 === 0 ? "C" : "A")).join(""), review: {}, words: [], startedAt: at - 4500000, submittedAt: at, device: "laptop" } };
  return { demo: true, cards, attempts, days, exams, scores: { vocab: 5.4, grammar: 6.5, context: 5.2 } };
}
