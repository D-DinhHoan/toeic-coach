import { test } from "node:test";
import assert from "node:assert/strict";
import { nextReview, addDays, newAllowance, buildSession, reviewedToday, INTERVALS, BACKLOG_LIMIT } from "../js/srs.js";

const today = "2026-12-20";

test("addDays crosses month and year boundaries", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2027-02-28", 1), "2027-03-01");
});

test("a new card answered right goes to box 1, wrong stays in box 0", () => {
  assert.deepEqual(nextReview(null, true, today), { box: 1, due: addDays(today, INTERVALS[1]), introduced: today, lastReview: today, reviews: 1, lapses: 0 });
  const wrong = nextReview(null, false, today);
  assert.equal(wrong.box, 0);
  assert.equal(wrong.due, addDays(today, 1));
  assert.equal(wrong.lapses, 1);
});

test("right moves up one box, wrong falls back to box 0, top box holds", () => {
  const card = { box: 3, due: today, introduced: "2026-12-01", reviews: 4, lapses: 1 };
  assert.equal(nextReview(card, true, today).box, 4);
  assert.equal(nextReview(card, false, today).box, 0);
  assert.equal(nextReview(card, false, today).introduced, "2026-12-01");
  assert.equal(nextReview({ box: 5 }, true, today).box, 5);
  assert.equal(nextReview({ box: 5 }, true, today).due, addDays(today, 30));
});

test("new cards stop when the backlog is over the limit", () => {
  const backlog = Object.fromEntries(Array.from({ length: BACKLOG_LIMIT + 1 }, (_, i) => [`c${i}`, { box: 1, due: "2026-12-01" }]));
  assert.equal(newAllowance(10, backlog, today), 0);
  assert.equal(newAllowance(10, {}, today), 10);
  assert.equal(newAllowance(10, { a: { box: 0, due: "2026-12-21", introduced: today } }, today), 9);
});

test("session lists due cards first, then the day's new cards", () => {
  const deck = ["a", "b", "c", "d", "e"].map((id) => ({ id }));
  const cards = { b: { box: 1, due: "2026-12-19" }, c: { box: 2, due: "2026-12-25" }, a: { box: 0, due: "2026-12-21", introduced: today, lastReview: today } };
  assert.deepEqual(buildSession(deck, cards, today, 2).map((e) => e.id), ["b", "d"]);
  assert.deepEqual(reviewedToday(deck, cards, today).map((e) => e.id), ["a"]);
});
