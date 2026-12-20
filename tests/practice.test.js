import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSet, partStats, makeAttempt } from "../js/practice.js";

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
