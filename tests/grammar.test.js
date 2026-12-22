import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { TOPICS, GROUPS, KINDS, topicStats, suggestTopic, lessonForQuestion, buildRun, gradeExercise, grammarAttempt, segments } from "../js/grammar.js";
import { checkLesson } from "../js/content.js";

const path = (name) => new URL(`../${name}`, import.meta.url);
const read = (name) => JSON.parse(readFileSync(path(name), "utf8"));
const passive = read("content/lessons/passive.json");
const by = (n) => passive.exercises[n - 1];
const attemptsFor = (id, right, total = 12) => Object.fromEntries(Array.from({ length: total }, (_, i) => [`${id}${i}`, { itemId: `gr-${id}-${String(i + 1).padStart(2, "0")}`, part: "grammar", ts: i + 1, correct: i < right }]));

test("16 chủ điểm, 4 nhóm đều nhau, mỗi chủ điểm một file đúng định dạng", () => {
  assert.equal(TOPICS.length, 16);
  GROUPS.forEach((_, g) => assert.equal(TOPICS.filter((t) => t.group === g).length, 4));
  assert.deepEqual(readdirSync(path("content/lessons")).sort(), TOPICS.map((t) => `${t.id}.json`).sort());
  for (const { id } of TOPICS) assert.deepEqual(checkLesson(read(`content/lessons/${id}.json`), id), []);
});

test("câu bài tập không trùng nhau, không trùng Part 5 và đề thi", () => {
  const seen = new Set(read("content/part5.json").map((q) => q.prompt));
  for (const file of readdirSync(path("content/exams")).filter((f) => /^e\d+\.json$/.test(f))) read(`content/exams/${file}`).part5.forEach((q) => seen.add(q.prompt));
  for (const { id } of TOPICS) for (const q of read(`content/lessons/${id}.json`).exercises) { assert.ok(!seen.has(q.prompt), q.prompt); seen.add(q.prompt); }
});

test("hàm kiểm tra bắt được bài thiếu phần và câu sửa có đáp án trùng phần sai", () => {
  const bad = structuredClone(passive);
  bad.examples.pop();
  bad.exercises[8].accept = ["Delivering."];
  bad.exercises[4].prompt = "The invoices ___ last week.";
  const problems = checkLesson(bad, "passive").join("\n");
  assert.match(problems, /examples/);
  assert.match(problems, /câu 9: accept trùng/);
  assert.match(problems, /câu 5/);
});

test("mọi chủ điểm đều nằm trong bộ nhớ đệm offline", () => {
  const sw = readFileSync(path("sw.js"), "utf8");
  for (const { id } of TOPICS) assert.ok(sw.includes(`"${id}"`) || sw.includes(`content/lessons/${id}.json`), id);
  for (const file of ["js/grammar.js", "js/views/grammar.js"]) assert.ok(sw.includes(file) && existsSync(path(file)), file);
});

test("chấm: bỏ qua hoa thường, dấu câu, viết tắt, nhưng không bỏ qua một chữ sai", () => {
  const typed = (accept, text) => gradeExercise({ kind: "type", accept }, { text }).correct;
  assert.ok(typed(["was sent"], " Was  sent. "));
  assert.ok(typed(["has not"], "hasn’t") && typed(["won't be"], "will not be") && typed(["cannot"], "can't"));
  assert.ok(!typed(["completed"], "complete"));
  assert.ok(!typed(["was sent"], "were sent") && !typed(["was sent"], ""));
});

test("câu sửa phải đúng cả vị trí và chữ", () => {
  assert.deepEqual(gradeExercise(by(9), { index: 1, text: "delivered" }), { correct: true, spot: true, answerText: "delivering → delivered" });
  assert.deepEqual([gradeExercise(by(9), { index: 1, text: "deliver" }).correct, gradeExercise(by(9), { index: 0, text: "delivered" }).spot], [false, false]);
  assert.deepEqual(segments(by(9).prompt).filter((s) => s.slot != null).map((s) => s.text), ["were", "delivering", "this morning"]);
});

test("một lượt có 6 câu, 2 câu mỗi kiểu, câu chưa làm ra trước", () => {
  const first = buildRun(passive.exercises, {});
  assert.deepEqual(first.map((q) => q.kind), KINDS.flatMap((k) => [k, k]));
  const attempts = Object.fromEntries(first.map((q) => { const { id, attempt } = grammarAttempt(q, { correct: true, answerText: "x" }, "phone", 5); return [id, attempt]; }));
  const second = buildRun(passive.exercises, attempts);
  assert.equal(new Set([...first, ...second].map((q) => q.id)).size, 12);
});

test("nắm khi làm đủ 12 câu và lần gần nhất đúng từ 10 câu, tụt xuống thì hết nắm", () => {
  assert.equal(topicStats(attemptsFor("passive", 10)).passive.mastered, true);
  assert.equal(topicStats(attemptsFor("passive", 9)).passive.mastered, false);
  assert.equal(topicStats(attemptsFor("passive", 10, 11)).passive.mastered, false);
  const slipped = { ...attemptsFor("passive", 10), again: { itemId: "gr-passive-01", part: "grammar", ts: 99, correct: false } };
  assert.equal(topicStats(slipped).passive.mastered, false);
});

test("gợi ý: dạng đang sai nhiều nhất trước, rồi tới ưu tiên 1, hết thì thôi", () => {
  const weak = { tag: "conditional", wrong: 5, total: 8 };
  assert.equal(suggestTopic({}, weak).topic.id, "conditional");
  assert.equal(suggestTopic(attemptsFor("conditional", 12), weak).topic.id, "past-vs-perfect");
  assert.equal(suggestTopic({}, { tag: "vocab", wrong: 5, total: 8 }).weak, null);
  assert.equal(suggestTopic(Object.assign({}, ...TOPICS.map((t) => attemptsFor(t.id, 12))), weak), null);
});

test("câu sai ở Part 5 dẫn về đúng bài học", () => {
  const q = (tags, answer, prompt = "") => ({ tags, choices: [answer], answer: 0, prompt });
  assert.equal(lessonForQuestion(q(["voice"], "was sent")).id, "passive");
  assert.equal(lessonForQuestion(q(["conditional", "disguised-opener"], "Had", "___ the manager known, she would have called.")).id, "inversion");
  assert.equal(lessonForQuestion(q(["disguised-opener"], "Given", "___ the drop in sales, we cut costs.")).id, "openers");
  assert.equal(lessonForQuestion(q(["disguised-opener"], "Founded", "___ in 1975, it is an old firm.")), null);
  assert.equal(lessonForQuestion(q(["vocab"], "x")), null);
});

test("báo cáo và lịch có số câu ngữ pháp, chỉ rõ câu đang sai", async () => {
  const { buildReport, partName } = await import("../js/report.js");
  const attempts = { a: { itemId: "gr-passive-01", part: "grammar", ts: 1, correct: true, answerText: "is cleaned" }, b: { itemId: "gr-passive-05", part: "grammar", ts: 2, correct: false, answerText: "was sent" } };
  const md = buildReport({ attempts, cards: {}, content: {}, baseline: { vocab: 5, grammar: 6.5, context: 5 }, goal: 1500, today: "2026-12-22" });
  assert.match(md, /\| Bị động: .+ \| 2 \| 1 \| gr-passive-05: "was sent" \|/);
  assert.equal(partName("grammar"), "Ngữ pháp");
});
