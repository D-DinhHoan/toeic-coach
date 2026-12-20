import { shuffle } from "./review.js";

function latestByItem(attempts) {
  const latest = {};
  for (const a of Object.values(attempts)) {
    if (!latest[a.itemId] || a.ts > latest[a.itemId].ts) latest[a.itemId] = a;
  }
  return latest;
}

export function buildSet(items, attempts, size = 10, rng = Math.random) {
  const latest = latestByItem(attempts);
  const unseen = shuffle(items.filter((q) => !latest[q.id]), rng);
  const byAge = (a, b) => latest[a.id].ts - latest[b.id].ts;
  const wrong = items.filter((q) => latest[q.id] && !latest[q.id].correct).sort(byAge);
  const right = items.filter((q) => latest[q.id]?.correct).sort(byAge);
  return [...unseen, ...wrong, ...right].slice(0, size);
}

export function partStats(attempts, part) {
  const mine = Object.values(attempts).filter((a) => a.part === part);
  return { done: new Set(mine.map((a) => a.itemId)).size, answered: mine.length, correct: mine.filter((a) => a.correct).length };
}

export function makeAttempt(item, picked, device, ts = Date.now()) {
  return {
    id: `${ts.toString(36)}-${item.id}`,
    attempt: { itemId: item.id, part: item.part, ts, device, correct: picked === item.answer, answerText: item.choices[picked], status: "done" }
  };
}

export function passageAttempts(passages, attempts) {
  const latest = Object.values(latestByItem(attempts));
  const out = {};
  for (const p of passages) {
    const mine = latest.filter((a) => a.itemId.startsWith(`${p.id}-`));
    if (mine.length) out[p.id] = { itemId: p.id, ts: Math.max(...mine.map((a) => a.ts)), correct: mine.every((a) => a.correct) };
  }
  return out;
}

export const flatten = (passages) => passages.flatMap((p) => p.questions.map((q) => ({ ...q, part: p.part, passage: p })));
