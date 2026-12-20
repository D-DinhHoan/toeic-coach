import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSet, partStats, makeAttempt, passageAttempts, flatten, makeTranslation, gradedAttempt, translateStats, translationQueue, gradeAll, GRADED_PARTS } from "../js/practice.js";

const items = Array.from({ length: 14 }, (_, i) => ({ id: `p5-${i}`, part: "part5", choices: ["a", "b", "c", "d"], answer: 0 }));
const attempt = (itemId, correct, ts) => ({ itemId, part: "part5", correct, ts, status: "done" });

test("a set has ten questions, unseen first, then wrong, then the oldest right ones", () => {
  const attempts = {
    a: attempt("p5-0", true, 1), b: attempt("p5-1", false, 2), c: attempt("p5-2", true, 3),
    d: attempt("p5-3", false, 4), e: attempt("p5-3", true, 5)
  };
  const ids = buildSet(items, attempts, 10, () => 0).map((q) => q.id);
  assert.equal(ids.length, 10);
  const unseen = items.slice(4).map((q) => q.id);
  assert.deepEqual(new Set(ids.slice(0, 10)), new Set(unseen));
  const all = buildSet(items, attempts, 14, () => 0).map((q) => q.id);
  assert.deepEqual(all.slice(10), ["p5-1", "p5-0", "p5-2", "p5-3"]);
});

test("stats count distinct questions done and accuracy over every attempt", () => {
  const attempts = { a: attempt("p5-0", true, 1), b: attempt("p5-0", false, 2), c: attempt("p5-1", true, 3), x: { itemId: "t-1", part: "translate", ts: 4 } };
  assert.deepEqual(partStats(attempts, "part5"), { done: 2, answered: 3, correct: 2 });
  assert.deepEqual(partStats({}, "part5"), { done: 0, answered: 0, correct: 0 });
});

test("an attempt records the picked text and whether it was right", () => {
  const { id, attempt: a } = makeAttempt(items[0], 2, "phone", 1700000000000);
  assert.ok(id.endsWith("-p5-0"));
  assert.deepEqual(a, { itemId: "p5-0", part: "part5", ts: 1700000000000, device: "phone", correct: false, answerText: "c", status: "done" });
});

const passages = ["p6-1", "p6-2", "p6-3"].map((id) => ({ id, part: "part6", questions: [1, 2].map((n) => ({ id: `${id}-${n}`, choices: ["a", "b", "c", "d"], answer: 0 })) }));

test("a passage counts as missed when any of its questions was last answered wrong", () => {
  const attempts = {
    a: { itemId: "p6-1-1", part: "part6", correct: true, ts: 1 }, b: { itemId: "p6-1-2", part: "part6", correct: false, ts: 2 },
    c: { itemId: "p6-2-1", part: "part6", correct: true, ts: 3 }, d: { itemId: "p6-2-2", part: "part6", correct: true, ts: 4 }
  };
  assert.deepEqual(passageAttempts(passages, attempts), {
    "p6-1": { itemId: "p6-1", ts: 2, correct: false },
    "p6-2": { itemId: "p6-2", ts: 4, correct: true }
  });
  assert.deepEqual(buildSet(passages, passageAttempts(passages, attempts), 3).map((p) => p.id), ["p6-3", "p6-1", "p6-2"]);
});

test("flatten keeps question order and links each question to its passage and part", () => {
  const qs = flatten(passages.slice(0, 2));
  assert.deepEqual(qs.map((q) => q.id), ["p6-1-1", "p6-1-2", "p6-2-1", "p6-2-2"]);
  assert.equal(qs[2].passage, passages[1]);
  assert.equal(makeAttempt(qs[0], 0, "laptop", 5).attempt.part, "part6");
});

test("a translation is saved as pending with the learner's text", () => {
  const { id, attempt: a } = makeTranslation({ id: "t-0001" }, "  Cuộc họp đã được dời.  ", "phone", 9);
  assert.ok(id.endsWith("-t-0001"));
  assert.deepEqual(a, { itemId: "t-0001", part: "translate", ts: 9, device: "phone", answerText: "Cuộc họp đã được dời.", status: "pending" });
});

test("grading marks the attempt done and right only when the verdict is correct", () => {
  const base = { itemId: "t-1", part: "translate", ts: 1, status: "pending", answerText: "x" };
  const good = gradedAttempt(base, { verdict: "dung", vocab: 8, grammar: 7, context: 6.5, errors: [] });
  assert.equal(good.status, "done");
  assert.equal(good.correct, true);
  assert.equal(gradedAttempt(base, { verdict: "gan_dung", vocab: 7, grammar: 7, context: 7, errors: [] }).correct, false);
  assert.equal(gradedAttempt(base, { vocab: 5, grammar: 7, context: 6, errors: [] }).correct, false);
});

test("translation stats count pending work and average graded scores", () => {
  const attempts = {
    a: { itemId: "t-1", part: "translate", status: "pending", ts: 1 },
    b: { itemId: "t-2", part: "translate", status: "done", ts: 2, ai: { vocab: 6, grammar: 8, context: 7 } },
    c: { itemId: "t-2", part: "translate", status: "done", ts: 3, ai: { vocab: 8, grammar: 8, context: 8 } },
    d: { itemId: "p5-1", part: "part5", correct: true, ts: 4 }
  };
  assert.deepEqual(translateStats(attempts), { done: 2, pending: 1, graded: 2, average: 7.5 });
  assert.deepEqual(translateStats({}), { done: 0, pending: 0, graded: 0, average: null });
});

test("the queue lists pending translations oldest first, then graded ones newest first", () => {
  const attempts = {
    a: { itemId: "t-1", part: "translate", status: "done", ts: 1 },
    b: { itemId: "t-2", part: "translate", status: "pending", ts: 5 },
    c: { itemId: "t-3", part: "translate", status: "pending", ts: 2 },
    d: { itemId: "t-4", part: "translate", status: "done", ts: 9 },
    e: { itemId: "p5-1", part: "part5", ts: 3 }
  };
  assert.deepEqual(translationQueue(attempts).map((j) => j.id), ["c", "b", "d", "a"]);
});

test("grading all keeps failures pending and stops when the AI is unreachable", async () => {
  const jobs = ["a", "b", "c", "d"].map((id) => ({ id }));
  const replies = { a: { status: "done", ai: {} }, b: { status: "pending", reason: "schema" }, c: { status: "pending", offline: true }, d: { status: "done", ai: {} } };
  const seen = [];
  const result = await gradeAll(jobs, async (job) => replies[job.id], { onUpdate: (job, state) => seen.push(`${job.id}:${state}`) });
  assert.deepEqual(result, { done: 1, failed: 2, stopped: "offline" });
  assert.deepEqual(seen, ["a:grading", "a:done", "b:grading", "b:pending", "c:grading", "c:pending"]);
});

test("grading all can be stopped between jobs", async () => {
  let calls = 0;
  const result = await gradeAll([{ id: "a" }, { id: "b" }], async () => { calls += 1; return { status: "done", ai: {} }; }, { shouldStop: () => calls >= 1 });
  assert.equal(calls, 1);
  assert.deepEqual(result, { done: 1, failed: 0, stopped: "user" });
});

test("writing shares the grading queue but keeps its own stats", () => {
  const { attempt } = makeTranslation({ id: "w-0001", part: "writing" }, " They review it. ", "phone", 7);
  assert.equal(attempt.part, "writing");
  assert.equal(attempt.answerText, "They review it.");
  const attempts = { a: { itemId: "t-1", part: "translate", status: "pending", ts: 1 }, w: { ...attempt } };
  assert.deepEqual(translationQueue(attempts).map((j) => j.id), ["a", "w"]);
  assert.equal(translateStats(attempts).pending, 1);
  assert.equal(translateStats(attempts, ["writing"]).pending, 1);
  assert.equal(translateStats(attempts, GRADED_PARTS).pending, 2);
});
