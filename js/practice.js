import { shuffle } from "./review.js";

export function latestByItem(attempts) {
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

export function makeTranslation(item, answer, device, ts = Date.now()) {
  return {
    id: `${ts.toString(36)}-${item.id}`,
    attempt: { itemId: item.id, part: item.part || "translate", ts, device, answerText: answer.trim(), status: "pending" }
  };
}

const meanScore = (ai) => (ai.vocab + ai.grammar + ai.context) / 3;

export function gradedAttempt(attempt, ai) {
  return { ...attempt, status: "done", ai, correct: ai.verdict ? ai.verdict === "dung" : meanScore(ai) >= 7 };
}

export const GRADED_PARTS = ["translate", "writing"];

export function translateStats(attempts, parts = ["translate"]) {
  const mine = Object.values(attempts).filter((a) => parts.includes(a.part));
  const graded = mine.filter((a) => a.status === "done" && a.ai);
  const average = graded.length ? Math.round((graded.reduce((sum, a) => sum + meanScore(a.ai), 0) / graded.length) * 10) / 10 : null;
  return { done: new Set(mine.map((a) => a.itemId)).size, pending: mine.filter((a) => a.status === "pending").length, graded: graded.length, average };
}

export function translationQueue(attempts) {
  const jobs = Object.entries(attempts).filter(([, a]) => GRADED_PARTS.includes(a.part)).map(([id, attempt]) => ({ id, attempt }));
  const pending = jobs.filter((j) => j.attempt.status === "pending").sort((x, y) => x.attempt.ts - y.attempt.ts);
  const graded = jobs.filter((j) => j.attempt.status !== "pending").sort((x, y) => y.attempt.ts - x.attempt.ts);
  return [...pending, ...graded];
}

export async function gradeAll(jobs, gradeOne, { onUpdate = () => {}, shouldStop = () => false } = {}) {
  let done = 0;
  let failed = 0;
  for (const job of jobs) {
    if (shouldStop()) return { done, failed, stopped: "user" };
    onUpdate(job, "grading");
    const result = await gradeOne(job);
    if (result.status === "done") {
      done += 1;
      onUpdate(job, "done", result);
    } else {
      failed += 1;
      onUpdate(job, "pending", result);
      if (result.offline) return { done, failed, stopped: "offline" };
    }
  }
  return { done, failed, stopped: shouldStop() ? "user" : null };
}
