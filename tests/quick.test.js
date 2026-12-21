import { test } from "node:test";
import assert from "node:assert/strict";
import { pickNext, weakestTag, leastPracticed, tagIndex } from "../js/quick.js";

const today = "2027-01-10";
const deck = [{ id: "v-a" }, { id: "v-b" }, { id: "v-c" }];
const content = {
  part5: [{ id: "p5-1", tags: ["voice"] }, { id: "p5-2", tags: ["voice"] }, { id: "p5-3", tags: ["voice", "vocab"] }, { id: "p5-4", tags: ["vocab"] }],
  part6: [{ id: "p6-1", questions: [{ id: "p6-1-1", tags: ["insert"] }] }],
  part2: [{ id: "l2-1", tags: ["wh"] }],
  part3: [{ id: "l3-1", questions: [{ id: "l3-1-1", tags: ["detail"] }] }]
};
const learned = { "v-a": { box: 2, due: "2027-02-01", introduced: "2027-01-01" }, "v-b": { box: 1, due: "2027-02-01", introduced: "2027-01-01" }, "v-c": { box: 1, due: "2027-02-01", introduced: "2027-01-01" } };
const miss = (itemId, part, ts, correct = false) => ({ itemId, part, ts, correct });
const voiceMisses = { a: miss("p5-1", "part5", 1), b: miss("p5-2", "part5", 2), c: miss("p5-3", "part5", 3), d: miss("p5-4", "part5", 4, true) };
const base = { deck, content, today, newPerDay: 10 };

test("due cards come first", () => {
  const cards = { ...learned, "v-a": { ...learned["v-a"], due: today } };
  const next = pickNext({ ...base, cards, attempts: voiceMisses });
  assert.equal(next.kind, "due");
  assert.equal(next.href, "#/review");
  assert.equal(next.due, 1);
});

test("then new words", () => {
  const next = pickNext({ ...base, cards: { "v-a": learned["v-a"] }, attempts: voiceMisses });
  assert.equal(next.kind, "new");
  assert.equal(next.cards, 2);
});

test("then the most missed tag, drilled in the part where it is missed", () => {
  const next = pickNext({ ...base, cards: learned, attempts: voiceMisses });
  assert.deepEqual([next.kind, next.tag, next.part, next.href], ["weak", "voice", "part5", "#/reading/part5/voice"]);
  assert.deepEqual([next.wrong, next.total], [3, 3]);
});

test("a tag needs three misses and a 40% miss rate to count as weak", () => {
  const index = tagIndex(content);
  assert.equal(weakestTag({ a: miss("p5-1", "part5", 1), b: miss("p5-2", "part5", 2) }, index), null);
  assert.ok(weakestTag(voiceMisses, index));
});

test("a miss fixed later no longer counts", () => {
  const fixed = { ...voiceMisses, e: miss("p5-1", "part5", 9, true) };
  assert.equal(weakestTag(fixed, tagIndex(content)), null);
});

test("with no weak spot, the least practised part of the other section is next", () => {
  const afterReading = { a: miss("p5-1", "part5", 1, true), b: miss("l2-1", "part2", 2, true), c: miss("p6-1-1", "part6", 3, true) };
  const next = pickNext({ ...base, cards: learned, attempts: afterReading });
  assert.deepEqual([next.kind, next.part, next.href], ["part", "part3", "#/listening/part3"]);
  assert.equal(leastPracticed({ a: miss("l2-1", "part2", 5, true) }), "part5");
  assert.equal(leastPracticed({}), "part5");
});

test("writing and translation never change the pick", () => {
  const attempts = { w: { itemId: "w-0001", part: "writing", ts: 9, status: "pending" }, t: { itemId: "t-0001", part: "translate", ts: 8, status: "pending" } };
  assert.equal(pickNext({ ...base, cards: learned, attempts }).part, "part5");
});
