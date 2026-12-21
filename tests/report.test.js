import { test } from "node:test";
import assert from "node:assert/strict";
import { weekStart, weeklyScores, currentScores, partRates, topTags, boxCounts, studyDays, recentErrors, buildReport } from "../js/report.js";

const baseline = { vocab: 5, grammar: 6.5, context: 5 };
const at = (iso, h = 12) => new Date(`${iso}T${String(h).padStart(2, "0")}:00:00`).getTime();
const content = {
  part5: [{ id: "p5-1", prompt: "The report ___ yesterday.", tags: ["voice"] }, { id: "p5-2", prompt: "We ___ it.", tags: ["vocab"] }],
  part2: [{ id: "l2-1", question: "Where is it?", tags: ["wh"] }],
  translate: [{ id: "t-1", en: "The board approved it." }],
  writing: [{ id: "w-1", words: ["review", "before"] }]
};
const ai = (v, g, c, errors = []) => ({ verdict: "gan_dung", vocab: v, grammar: g, context: c, errors, tip_vi: "" });
const attempts = {
  a: { itemId: "p5-1", part: "part5", ts: at("2026-12-21"), correct: false, answerText: "reported" },
  b: { itemId: "p5-2", part: "part5", ts: at("2026-12-21", 13), correct: true, answerText: "met" },
  c: { itemId: "l2-1", part: "part2", ts: at("2026-12-22"), correct: false, answerText: "Yes, it is." },
  d: { itemId: "t-1", part: "translate", ts: at("2026-12-16"), status: "done", ai: ai(4, 6, 5, [{ span: "board", learner: "Cái bảng", tag: "polysemy", explain_vi: "x" }]) },
  e: { itemId: "t-1", part: "translate", ts: at("2026-12-23"), status: "done", ai: ai(8, 7, 7) },
  f: { itemId: "t-1", part: "translate", ts: at("2026-12-24"), status: "pending" },
  g: { itemId: "w-1", part: "writing", ts: at("2026-12-24"), status: "done", ai: ai(7, 5, 8, [{ span: "She review", fix: "She reviews", tag: "structure", explain_vi: "x" }]) }
};
const cards = { "v-a": { box: 0, introduced: "2026-12-20" }, "v-b": { box: 3, lastReview: "2026-12-21" }, "v-c": { box: 5 }, "g-a": { box: 4 } };

test("weeks start on Monday", () => {
  assert.equal(weekStart("2026-12-21"), "2026-12-21");
  assert.equal(weekStart("2026-12-27"), "2026-12-21");
  assert.equal(weekStart("2026-12-16"), "2026-12-14");
});

test("weekly scores start from the baseline and average graded translations per week", () => {
  const weeks = weeklyScores(attempts, baseline);
  assert.deepEqual(weeks[0], { week: null, ...baseline, n: 0 });
  assert.deepEqual(weeks.slice(1).map((w) => [w.week, w.vocab, w.n]), [["2026-12-14", 4, 1], ["2026-12-21", 8, 1]]);
  assert.deepEqual(currentScores(attempts), { vocab: 6, grammar: 6.5, context: 6, n: 2 });
  assert.equal(currentScores({}), null);
});

test("part rates, mastered words, study days", () => {
  const rates = Object.fromEntries(partRates(attempts).map((p) => [p.part, p.rate]));
  assert.equal(rates.part5, 50);
  assert.equal(rates.part2, 0);
  assert.equal(rates.part7, null);
  assert.deepEqual(boxCounts(cards), { counts: [1, 0, 0, 1, 0, 1], mastered: 2 });
  assert.equal(studyDays(attempts, cards), 6);
});

test("top tags merge quiz misses and AI errors", () => {
  const tags = topTags(attempts, content);
  assert.deepEqual(tags.map((t) => t.tag).sort(), ["polysemy", "structure", "voice", "wh"]);
  assert.ok(tags.every((t) => t.count === 1));
});

test("recent errors are newest first and say what went wrong", () => {
  const errors = recentErrors(attempts, content);
  assert.deepEqual(errors.map((e) => e.itemId), ["w-1", "l2-1", "p5-1", "t-1"]);
  assert.match(errors[0].detail, /She review → She reviews/);
  assert.match(errors[3].detail, /board \(bạn viết: Cái bảng\)/);
});

test("the markdown report has every section the spec asks for", () => {
  const md = buildReport({ attempts, cards, content, baseline, goal: 1500, today: "2026-12-24", days: 3, tagNames: { voice: "Chủ động / bị động" } });
  for (const heading of ["Số ngày học: **6**", "Từ đã thuộc (hộp ≥ 3): **2 / 1500**", "## Thẻ theo hộp", "## 3 cột điểm", "## Tỉ lệ đúng theo Part", "## Top lỗi hay mắc", "## 10 lỗi gần nhất"]) {
    assert.ok(md.includes(heading), heading);
  }
  assert.match(md, /\| Gốc \(bài test 19\/12\) \| 5 \| 6\.5 \| 5 \|/);
  assert.match(md, /Chủ động \/ bị động \(`voice`\): 1 lần/);
  assert.match(md, /\| Part 5 \(Reading\) \| 2 \| 1 \| 50% \|/);
});
