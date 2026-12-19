import { test } from "node:test";
import assert from "node:assert/strict";
import { buildChoices, needsChoice, shuffle, summarize } from "../js/review.js";

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const deck = [
  { id: "v-meet", kind: "vocab", pos: "verb", office_vi: "đáp ứng", common_vi: "gặp" },
  { id: "v-ship", kind: "vocab", pos: "verb", office_vi: "gửi hàng", common_vi: "con tàu" },
  { id: "v-run", kind: "vocab", pos: "verb", office_vi: "điều hành", common_vi: "chạy" },
  { id: "v-fee", kind: "vocab", pos: "noun", office_vi: "phí", common_vi: "" },
  { id: "g-x", kind: "grammar", pattern: "Given", meaning_vi: "xét đến" }
];

test("polysemy cards get exactly one right answer, the everyday trap and two decoys", () => {
  const choices = buildChoices(deck[0], deck, seeded(7));
  assert.equal(choices.length, 4);
  assert.equal(choices.filter((c) => c.kind === "right").length, 1);
  assert.deepEqual(choices.find((c) => c.kind === "trap"), { text: "gặp", kind: "trap" });
  assert.equal(choices.filter((c) => c.kind === "wrong").length, 2);
  assert.equal(new Set(choices.map((c) => c.text)).size, 4);
});

test("decoys prefer the same part of speech", () => {
  const choices = buildChoices(deck[0], deck, seeded(3));
  assert.ok(choices.filter((c) => c.kind === "wrong").every((c) => ["gửi hàng", "điều hành"].includes(c.text)));
});

test("only vocab with an everyday meaning is a multiple-choice card", () => {
  assert.equal(needsChoice(deck[0]), true);
  assert.equal(needsChoice(deck[3]), false);
  assert.equal(needsChoice(deck[4]), false);
});

test("shuffle keeps every item", () => {
  assert.deepEqual(shuffle([1, 2, 3, 4], seeded(11)).sort(), [1, 2, 3, 4]);
});

test("summary counts remembered and tomorrow's due cards", () => {
  const results = [{ correct: true }, { correct: false }, { correct: true }];
  const cards = { a: { due: "2026-12-21" }, b: { due: "2026-12-25" }, c: { due: "2026-12-20" } };
  assert.deepEqual(summarize(results, cards, "2026-12-20"), { total: 3, remembered: 2, forgotten: 1, tomorrow: 2 });
});
