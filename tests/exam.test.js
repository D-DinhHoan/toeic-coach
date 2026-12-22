import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RANGES, MINUTES, newDraft, submitDraft, parseKey, missing, grade, weakSpots, previous, partOf, choicesFor, isFixed, examReport, setAt } from "../js/exam.js";
import { buildLog, dayStatus } from "../js/daylog.js";
import { focusPool } from "../js/views/reading.js";
import { LESSONS } from "../js/quick.js";

const sheet = (parts, now = 0) => newDraft({ title: "Đề 1", parts, minutes: 120 }, now);
const exam = (parts, answers, key, extra = {}) => ({ ...submitDraft({ ...sheet(parts), answers }, "laptop", 60000), key, ...extra });

test("đủ 7 Part là 200 câu, 120 phút, Part 2 chỉ có 3 đáp án", () => {
  assert.equal(sheet(Object.keys(RANGES)).numbers.length, 200);
  assert.equal(Object.values(MINUTES).reduce((a, b) => a + b), 120);
  assert.deepEqual([6, 7, 31, 32, 100, 101, 146, 147, 200].map(partOf), ["part1", "part2", "part2", "part3", "part4", "part5", "part6", "part7", "part7"]);
  assert.deepEqual(choicesFor(7), ["A", "B", "C"]);
  assert.deepEqual(sheet(["part7", "part5"]).numbers.slice(0, 2), [101, 102]);
});

test("quá giờ khi app đóng: nộp đúng những gì đã chọn, giờ nộp là lúc hết giờ", () => {
  const draft = { ...sheet(["part5"], 1000), answers: setAt("-".repeat(30), 2, "C") };
  const done = submitDraft(draft, "laptop", draft.endsAt + 9e6);
  assert.equal(done.submittedAt, draft.endsAt);
  assert.equal(done.answers[2], "C");
  assert.equal(submitDraft(draft, "laptop", 5000).submittedAt, 5000);
});

test("đọc chuỗi đáp án: chuỗi liền, có số, bảng xuống dòng", () => {
  const { numbers } = sheet(["part6"]);
  const full = "ABCDABCDABCDABCD";
  assert.equal(parseKey(full, numbers).key, full);
  assert.equal(parseKey("abcd abcd\nABCD, ABCD", numbers).key, full);
  assert.equal(parseKey(numbers.map((n, i) => `${n}. ${full[i]}`).join("  "), numbers).key, full);
  assert.equal(parseKey(numbers.map((n, i) => `${n}\n(${full[i]})`).join("\n"), numbers).key, full);
  assert.equal(parseKey(numbers.map((n, i) => `${n}${full[i]}`).join(""), numbers).key, full);
  assert.equal(parseKey(`Part 6: ${full}`, numbers).key, full);
  assert.equal(parseKey(`${full}AB`, numbers).extra, 2);
});

test("đáp án đánh số lại từ 1 vẫn khớp", () => {
  const p2 = sheet(["part2"]).numbers;
  const letters = p2.map((_, i) => "ABC"[i % 3]);
  assert.equal(parseKey(letters.map((l, i) => `${i + 1}. ${l}`).join(" "), p2).key, letters.join(""));
  assert.equal(parseKey("7. A 8. B", p2).key.slice(0, 3), "AB-");
});

test("thiếu đáp án hoặc đáp án không hợp lệ thì chỉ đúng câu đó", () => {
  const d = sheet(["part5"]);
  const text = d.numbers.filter((n) => n !== 104 && n !== 130).map((n) => `${n}. A`).join(" ");
  assert.deepEqual(missing(d, parseKey(text, d.numbers).key), [104, 130]);
  assert.deepEqual(missing(sheet(["part2"]), parseKey("7. D", sheet(["part2"]).numbers).key).slice(0, 1), [7]);
  assert.equal(answeredKey(parseKey("không có gì", d.numbers).key), 0);
});
const answeredKey = (key) => key.replace(/-/g, "").length;

test("chấm: bỏ trống không lẫn với chọn sai, câu thiếu đáp án không tính", () => {
  const g = grade(exam(["part6"], "AAAA-AAAAAAAAAAA", "AABAA-AAAAAAAAAA"));
  assert.equal(g.total, 15);
  assert.equal(g.correct, 13);
  assert.equal(g.blank, 1);
  assert.deepEqual(g.wrong, [{ n: 133, part: "part6", picked: "A", answer: "B" }]);
  assert.equal(g.reading.total, 15);
  assert.equal(g.listening.total, 0);
});

test("phần yếu: chưa chữa thì theo Part, đã chữa thì theo dạng và lý do, tối đa 3", () => {
  const all = Object.keys(RANGES);
  const bad = exam(all, "B".repeat(200), "A".repeat(200));
  const byPart = weakSpots(bad);
  assert.equal(byPart.length, 3);
  assert.deepEqual(byPart.map((s) => s.part), ["part7", "part3", "part4"]);
  const review = { 101: { tag: "voice", cause: "grammar" }, 102: { tag: "voice", cause: "vocab" }, 103: { tag: "polysemy", cause: "vocab" }, 104: { tag: "unknown", cause: "vocab" } };
  assert.deepEqual(weakSpots({ ...bad, review }).map((s) => [s.kind, s.tag || s.cause, s.wrong, s.href]), [["tag", "voice", 2, "#/reading/part5/voice"], ["cause", "vocab", 3, "#/review"]]);
  assert.equal(weakSpots(exam(["part5"], "A".repeat(30), "A".repeat(30))).length, 0);
  const onlyP1 = weakSpots(exam(["part1"], "BBBBBB", "AAAAAA"));
  assert.deepEqual([onlyP1[0].part, onlyP1[0].href], ["part1", null]);
});

test("link luyện tập theo dạng luôn ra bài", () => {
  const read = (name) => JSON.parse(readFileSync(new URL(`../content/${name}.json`, import.meta.url), "utf8"));
  const content = { part5: read("part5"), part6: read("part6"), part7: read("part7"), ...read("listening") };
  for (const part of Object.keys(LESSONS)) assert.ok(focusPool(content[part], "voice").length > 0);
  for (const cause of ["grammar", "listen", "read", "time"]) {
    const part = cause === "listen" ? "part1" : "part5";
    const parts = [part];
    const size = RANGES[part][1] - RANGES[part][0] + 1;
    const n = RANGES[part][0];
    const [spot] = weakSpots(exam(parts, "B".repeat(size), "A".repeat(size), { review: { [n]: { cause }, [n + 1]: { cause } } }));
    assert.match(spot.href, /^#\/(reading|listening)\/part[2-7](\/structure)?$/);
  }
});

test("câu đã chữa: cần đủ lý do và dạng câu, Part 1 chỉ cần lý do", () => {
  const e = { review: { 1: { cause: "listen" }, 101: { cause: "vocab" }, 102: { cause: "vocab", tag: "unknown" } } };
  assert.deepEqual([[1, "part1"], [101, "part5"], [102, "part5"], [103, "part5"]].map(([n, part]) => isFixed(e, { n, part })), [true, false, true, false]);
});

test("so với lần trước cùng loại đề", () => {
  const a = { ...exam(["part5"], "A".repeat(30), "A".repeat(30)), submittedAt: 1 };
  const b = { ...a, submittedAt: 3, answers: "B".repeat(30) };
  const other = { ...exam(["part6"], "A".repeat(16), "A".repeat(16)), submittedAt: 2 };
  assert.equal(previous({ a, b, other }, "b").correct, 30);
  assert.equal(previous({ a, b, other }, "a"), null);
  assert.equal(previous({ a: { ...a, key: null }, b }, "b"), null);
});

test("báo cáo có câu sai, lý do và từ chưa biết, không có chỗ nào undefined", () => {
  const e = exam(["part5"], "B" + "A".repeat(29), "A".repeat(30), { review: { 101: { tag: "voice", cause: "grammar" } }, words: ["itinerary"] });
  const md = examReport(e, { day: "2026-12-22", tagNames: { voice: "Chủ động / bị động" } });
  assert.match(md, /\| 101 \| Part 5 \| B \| A \| Chủ động \/ bị động \| Hiểu sai ngữ pháp \|/);
  assert.match(md, /itinerary/);
  assert.doesNotMatch(md, /undefined|NaN/);
});

test("nộp phiếu tính là 1 bài: hết thẻ thì đạt, chưa hết thẻ thì chưa, phiếu trắng không tính", () => {
  const at = new Date("2026-12-20T10:00:00").getTime();
  const e = { ...exam(["part5"], "A".repeat(30), null), submittedAt: at };
  const status = (days, x) => dayStatus(buildLog({ days, exams: { x } }), "2026-12-20", "2026-12-21");
  const cleared = { "2026-12-20": { reviewed: 5, cleared: true } };
  assert.equal(status(cleared, e), "met");
  assert.equal(status({}, e), "partial");
  assert.equal(status(cleared, { ...e, answers: "-".repeat(30) }), "partial");
  assert.equal(buildLog({ exams: { x: { ...e, key: "A".repeat(30) } } }).byDay["2026-12-20"].exams[0].correct, 30);
});
