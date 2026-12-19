import { test } from "node:test";
import assert from "node:assert/strict";
import { weightForBox, progressForBox, widthForWord, todayWords, daysUntil, NEW_WEIGHT } from "../js/mastery.js";

test("weight grows with box and clamps", () => {
  assert.equal(weightForBox(null), NEW_WEIGHT);
  assert.equal(weightForBox(0), 200);
  assert.ok(weightForBox(0) > NEW_WEIGHT);
  assert.equal(weightForBox(5), 900);
  assert.equal(weightForBox(9), 900);
  assert.ok(weightForBox(3) > weightForBox(2));
});

test("progress runs 0 to 1", () => {
  assert.equal(progressForBox(null), 0);
  assert.ok(progressForBox(0) > 0 && progressForBox(0) < progressForBox(1));
  assert.equal(progressForBox(5), 1);
});

test("long words get condensed, short words wide", () => {
  assert.ok(widthForWord("headquarters") < widthForWord("meet"));
  assert.ok(widthForWord("a") <= 125);
  assert.ok(widthForWord("internationalization") >= 25);
  assert.ok(widthForWord("headquarters") <= 50);
});

test("today words put due cards before new ones and respect the limit", () => {
  const vocab = [{ id: "a" }, { id: "b" }, { id: "c" }, { id: "d" }];
  const cards = { b: { box: 1, due: "2026-12-18" }, c: { box: 2, due: "2026-12-30" } };
  const ids = todayWords(vocab, cards, "2026-12-19", 3).map((v) => v.id);
  assert.deepEqual(ids, ["b", "a", "d"]);
});

test("days until exam never negative", () => {
  assert.equal(daysUntil("2026-12-20", "2026-12-19"), 1);
  assert.equal(daysUntil("2026-12-01", "2026-12-19"), 0);
});
