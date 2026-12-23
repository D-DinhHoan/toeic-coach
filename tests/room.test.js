import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { UNIT, UNITS, READING_MINUTES, LISTENING, LISTENING_END, SOUND_CHECK, STUDIO, skipTo, examItems, examScript, fullPair, newRoomDraft, submitDraft, grade, weakSpots, previous, examReport, partOf, setAt } from "../js/exam.js";
import { checkExam } from "../js/content.js";
import { clipKey, readPack } from "../js/speech.js";

const path = (name) => new URL(`../${name}`, import.meta.url);
const read = (name) => JSON.parse(readFileSync(path(name), "utf8"));
const units = UNITS.map((u) => ({ ...u, data: read(`content/exams/${u.id}.json`) }));
const items = examItems(units[0].data);
const questions = items.flatMap((x) => x.questions);
const start = (options = {}) => newRoomDraft(items, { units: ["e01"], title: "Đề 1", ...options }, 1000);
const finish = (answers, options) => ({ ...submitDraft({ ...start(options), answers, endsAt: 9e6 }, "laptop", 8e6) });
const flip = (letter) => (letter === "A" ? "B" : "A");

const texts = (unit) => Object.values(unit).flat().flatMap((x) => [
  ...(x.lines || []).map((l) => l.text), ...(x.docs || []).map((d) => d.text), x.question, x.part === "part5" ? x.prompt : null, x.part === "part1" ? x.choices[x.answer] : null
]).filter(Boolean);

test("mỗi nửa đề đủ 3/14/18/15/15/8/27 câu và đúng định dạng", () => {
  for (const { id, data } of units) assert.deepEqual(checkExam(data, UNIT), [], id);
  assert.deepEqual(questions.map((q) => q.n), Array.from({ length: 100 }, (_, i) => i + 1));
  for (const q of questions) assert.equal(partOf(q.n, { source: "app", units: ["e01"] }), q.part);
});

test("hàm kiểm tra đề bắt được thiếu câu và thiếu ảnh", () => {
  const bad = structuredClone(units[0].data);
  bad.part2.pop();
  bad.part1[0].img = "";
  const problems = checkExam(bad, UNIT);
  assert.ok(problems.some((p) => p.startsWith("part2: có 13")));
  assert.ok(problems.some((p) => p.startsWith("part1[0]")));
});

test("câu chữ và mã câu không trùng ngân hàng luyện tập hay đề khác", () => {
  const { part2, part3, part4 } = read("content/listening.json");
  const bank = { part2, part3, part4, part5: read("content/part5.json"), part6: read("content/part6.json"), part7: read("content/part7.json") };
  const seen = new Set(texts(bank));
  const ids = new Set(Object.values(bank).flat().map((x) => x.id));
  for (const { data } of units) {
    for (const text of texts(data)) { assert.ok(!seen.has(text), text); seen.add(text); }
    for (const x of Object.values(data).flat()) { assert.ok(!ids.has(x.id), x.id); ids.add(x.id); }
  }
});

test("ảnh Part 1 có file thật, dưới 150 KB, có nguồn và giấy phép tự do", () => {
  const photos = read("content/exams/photos.json");
  for (const { data } of units) {
    for (const { img } of data.part1) {
      assert.ok(existsSync(path(`content/exams/img/${img}`)), img);
      assert.ok(statSync(path(`content/exams/img/${img}`)).size < 150 * 1024, img);
      assert.match(photos[img].license, /^(CC0|Public domain)$/);
      assert.match(photos[img].source, /^https:/);
    }
  }
});

test("đáp án đúng rải đều A đến D", () => {
  for (const { data } of units) {
    const four = examItems(data).flatMap((x) => x.questions).filter((q) => q.choices.length === 4);
    for (const n of [0, 1, 2, 3]) {
      const share = four.filter((q) => q.answer === n).length / four.length;
      assert.ok(share >= 0.15 && share <= 0.35, `${"ABCD"[n]} ${share}`);
    }
  }
});

test("Enter: chưa chọn thì phải nghe hết, chọn đủ thì qua bài sau, phần câu hỏi thì qua câu kế", () => {
  const pair = items.find((x) => x.part === "part2");
  const two = examScript(pair);
  assert.equal(skipTo(two, 1, 1, false), null);
  assert.equal(skipTo(two, two.length - 1, 1, false), null);
  assert.equal(skipTo(two, two.length - 1, 1, true), two.length);
  assert.equal(skipTo(two, 1, 0, false), two.length);
  const talk = items.find((x) => x.part === "part3");
  const lines = examScript(talk);
  const heard = talk.questions.map((q) => lines.findIndex((l) => l.n === q.n));
  assert.equal(skipTo(lines, heard[0] - 1, 2, false), null);
  assert.equal(skipTo(lines, heard[0], 3, false), heard[1]);
  assert.equal(skipTo(lines, heard[1] + 1, 2, true), heard[2]);
  assert.equal(skipTo(lines, heard[2], 1, true), lines.length);
});

test("tiếng thu sẵn: mỗi giọng đủ mọi câu của từng đề và mọi cặp Đủ đề", () => {
  const papers = units.map((u) => u.data);
  for (const gender of ["W", "M"]) {
    for (const voice of Object.keys(STUDIO[gender])) {
      const clips = new Map(["say", ...UNITS.map((u) => u.id)].flatMap((name) => readPack(readFileSync(path(`content/exams/audio/${voice}/${name}.bin`)))));
      const check = (lines) => lines.filter((l) => l.speaker[0] === gender).forEach((l) => assert.ok(clips.get(clipKey(l))?.size > 1500, `${voice} ${clipKey(l)}`));
      check([...SOUND_CHECK, ...LISTENING_END]);
      papers.forEach((a, i) => papers.slice(i).forEach((b) => check(examItems(...new Set([a, b])).filter((x) => LISTENING.includes(x.part)).flatMap(examScript))));
    }
  }
});

test("kịch bản audio: mỗi bài một lần, chờ 5 giây ở Part 1–2, 8 giây mỗi câu ở Part 3–4, không đọc đáp án in sẵn", () => {
  for (const entry of items.filter((x) => LISTENING.includes(x.part))) {
    const lines = examScript(entry);
    assert.equal(lines.filter((l) => l.text === "Part 1." || l.text === "Part 3.").length, entry.opens && ["part1", "part3"].includes(entry.part) ? 1 : 0);
    if (["part1", "part2"].includes(entry.part)) assert.equal(lines.at(-1).pause, 5000);
    else {
      assert.deepEqual(lines.filter((l) => l.pause === 8000).map((l) => l.n), entry.questions.map((q) => q.n));
      assert.ok(!lines.some((l) => entry.questions.some((q) => l.text.includes(`A. ${q.choices[0]}`))));
    }
    assert.ok(lines.every((l) => l.text && l.speaker && l.pause >= 0));
  }
});

test("bắt đầu thi: Listening chưa có giờ kết thúc, chỉ Reading thì đồng hồ chạy ngay từ câu 51", () => {
  assert.equal(start().endsAt, null);
  const reading = start({ readingOnly: true });
  assert.equal(reading.endsAt, 1000 + READING_MINUTES * 60000);
  assert.deepEqual([reading.numbers[0], reading.numbers.length, reading.cur], [51, 50, 51]);
  assert.equal(start({ repeat: true }).title, "Đề 1, làm lại");
});

test("nộp bài: đủ trường cho Firestore, không có undefined, quá giờ thì lấy giờ kết thúc", () => {
  const draft = { ...start(), answers: setAt("-".repeat(100), 60, "C"), endsAt: 5000, seconds: { part5: 12.4, part6: 0, part7: 3 } };
  const done = submitDraft(draft, "laptop", 9e9);
  assert.deepEqual(Object.keys(done).sort(), ["answers", "device", "interrupted", "key", "numbers", "repeat", "seconds", "source", "startedAt", "submittedAt", "title", "units"]);
  assert.ok(Object.values(done).every((v) => v !== undefined));
  assert.deepEqual([done.submittedAt, done.seconds.part5, done.answers[60]], [5000, 12, "C"]);
});

test("chấm theo số câu của nửa đề", () => {
  const { key } = start();
  const g = grade(finish(key));
  assert.deepEqual([g.correct, g.listening.total, g.reading.total], [100, 50, 50]);
  assert.deepEqual(g.parts.map((p) => p.total), Object.values(UNIT));
  assert.equal(weakSpots(finish(key), undefined, questions).length, 0);
});

test("phần yếu theo dạng câu: từ 3 câu trở lên, đúng dưới 70%, tối đa 3 mục, câu trống cũng tính", () => {
  const { key } = start();
  const miss = (test) => finish([...key].map((l, i) => (test(questions[i], i) ? flip(l) : l)).join(""));
  const voice = weakSpots(miss((q) => q.tags.includes("voice")), undefined, questions);
  assert.deepEqual([voice[0].tag, voice[0].wrong, voice[0].total, voice[0].href], ["voice", 3, 3, "#/reading/part5/voice"]);
  assert.equal(weakSpots(miss((q) => q.tags.includes("causative")), undefined, questions).length, 0);
  assert.equal(weakSpots(finish("-".repeat(100)), undefined, questions).length, 3);
  const photo = weakSpots(miss((q) => q.part === "part1"), undefined, questions);
  assert.deepEqual([photo[0].tag, photo[0].href], ["photo", null]);
  assert.equal(weakSpots(miss((q) => q.part === "part7"))[0].kind, "part");
});

test("so với lần trước chỉ tính cùng loại đề", () => {
  const a = { ...finish(start().key), submittedAt: 1 };
  const b = { ...a, submittedAt: 3 };
  const sheet = { ...a, source: "sheet", submittedAt: 2 };
  assert.equal(previous({ a, b, sheet }, "b").correct, 100);
  assert.equal(previous({ b, sheet }, "b"), null);
});

test("báo cáo đề trong app có mã câu, dạng câu và thời gian, không có undefined", () => {
  const { key } = start();
  const e = { ...finish(flip(key[0]) + key.slice(1)), seconds: { part5: 540, part6: 280, part7: 0 }, interrupted: true };
  const md = examReport(e, { day: "2026-12-22", tagNames: { photo: "Tả tranh" }, questions });
  assert.match(md, /\| 1 \| Part 1 \| [A-D] \| [A-D] \| Tả tranh \| l1-e01-1 \|/);
  assert.match(md, /09:00 \/ 05:00/);
  assert.match(md, /ngắt quãng/);
  assert.doesNotMatch(md, /undefined|NaN|Từ chưa biết/);
  assert.doesNotMatch(examReport(e, { day: "2026-12-22" }), /undefined|NaN/);
});

test("đủ đề: hai nửa đề ghép theo Part ra 200 câu, Reading 75 phút, chấm và mốc giờ đúng", () => {
  const paper = examItems(units[2].data, units[3].data);
  const all = paper.flatMap((x) => x.questions);
  const exam = { source: "app", units: ["e03", "e04"] };
  assert.deepEqual(all.map((q) => q.n), Array.from({ length: 200 }, (_, i) => i + 1));
  for (const q of all) assert.equal(partOf(q.n, exam), q.part);
  assert.equal(new Set(all.map((q) => q.id)).size, new Set(units.slice(2, 4).flatMap((u) => examItems(u.data)).flatMap((x) => x.questions.map((q) => q.id))).size);
  assert.deepEqual(paper.filter((x) => x.opens).map((x) => x.part), Object.keys(UNIT));
  const docs = paper.filter((x) => x.part === "part7").map((x) => x.item.docs.length);
  assert.deepEqual(docs, [...docs].sort());
  const draft = newRoomDraft(paper, { units: exam.units, title: "Đủ đề 3 + 4", readingOnly: true }, 1000);
  assert.deepEqual([draft.endsAt, draft.numbers.length, draft.cur], [1000 + 75 * 60000, 100, 101]);
  const full = newRoomDraft(paper, { units: exam.units, title: "Đủ đề 3 + 4" }, 1000);
  const done = { ...submitDraft({ ...full, answers: full.key, endsAt: 9e6 }, "laptop", 8e6), seconds: { part5: 540, part6: 0, part7: 0 } };
  const g = grade(done);
  assert.deepEqual([g.correct, g.listening.total, g.reading.total], [200, 100, 100]);
  assert.deepEqual(g.parts.map((p) => p.total), Object.values(UNIT).map((n) => n * 2));
  const md = examReport(done, { day: "2026-12-22", questions: all });
  assert.match(md, /09:00 \/ 10:00/);
  assert.match(md, /e03\.json và content\/exams\/e04\.json/);
  const half = finish(start().key);
  assert.equal(previous({ half: { ...half, submittedAt: 1 }, done }, "done"), null);
});

test("nửa đề giữ nguyên thứ tự câu như lúc soạn", () => {
  for (const { data } of units) assert.deepEqual(examItems(data).map((x) => x.item), Object.keys(UNIT).flatMap((part) => data[part]));
});

test("đủ đề lấy hai nửa đề chưa làm, để dành Đề 1 và 2, hết đề mới thì lấy đề làm lâu nhất", () => {
  const ids = (exams) => fullPair(exams).map((u) => u.id).join();
  const did = (submittedAt, ...list) => ({ units: list, submittedAt });
  assert.equal(ids({}), "e07,e08");
  const late = { new: did(3, "e05", "e06", "e07", "e08") };
  assert.equal(ids(late), "e03,e04");
  assert.equal(ids({ ...late, a: did(5, "e03") }), "e02,e04");
  assert.equal(ids({ ...late, a: did(5, "e03", "e04"), sheet: { submittedAt: 9 } }), "e01,e02");
  const three = { a: did(5, "e03", "e04", "e05", "e06", "e07", "e08"), b: did(7, "e01") };
  assert.equal(ids(three), "e02,e08");
  assert.deepEqual(fullPair(three).map((u) => u.at), [0, 5]);
  assert.equal(ids({ ...three, c: did(9, "e02") }), "e07,e08");
});
