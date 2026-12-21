import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { addToDay, buildLog, dayInfo, dayStatus, monthSummary, lastMissRun, pace } from "../js/daylog.js";
import { jabSituation, pickJab, nudgeFor, JAB_VARS } from "../js/jabs.js";
import { pickHook } from "../js/hooks.js";

const ts = (iso, hour = 10) => new Date(`${iso}T${String(hour).padStart(2, "0")}:00:00`).getTime();
const today = "2026-12-21";
const days = {
  "2026-12-10": { device: "phone", openedAt: 1 },
  "2026-12-15": { reviewed: 30, newWords: 10, cleared: true },
  "2026-12-16": { reviewed: 12 },
  "2026-12-20": { reviewed: 5, drilled: 8, drillMissed: 2, cleared: true },
  "2026-12-21": { reviewed: 3 }
};
const attempts = {
  a: { part: "part5", ts: ts("2026-12-15"), correct: true },
  b: { part: "part5", ts: ts("2026-12-15"), correct: false },
  c: { part: "translate", ts: ts("2026-12-12"), status: "done", ai: { vocab: 6, grammar: 7, context: 5 } },
  d: { part: "translate", ts: ts("2026-12-16"), status: "pending" }
};
const cards = { "v-a": { introduced: "2026-12-12", lastReview: "2026-12-13" }, "v-b": { introduced: "2026-12-15" }, "g-c": { introduced: "2026-12-15" } };
const log = buildLog({ days, attempts, cards });

test("addToDay cộng dồn số đếm, giữ trường cũ, cleared chỉ bật lên", () => {
  const rec = addToDay(addToDay({ device: "phone" }, { reviewed: 3 }), { reviewed: 2, cleared: true });
  assert.deepEqual(rec, { device: "phone", reviewed: 5, cleared: true });
  assert.equal(addToDay(rec, { drilled: 1 }).cleared, true);
});

test("ngày học đầu tiên bỏ qua doc chỉ có openedAt", () => {
  assert.equal(log.first, "2026-12-12");
});

test("phân loại trạng thái ngày", () => {
  assert.equal(dayStatus(log, "2026-12-11", today), "empty");
  assert.equal(dayStatus(log, "2026-12-12", today), "partial");
  assert.equal(dayStatus(log, "2026-12-14", today), "missed");
  assert.equal(dayStatus(log, "2026-12-15", today), "met");
  assert.equal(dayStatus(log, "2026-12-16", today), "partial");
  assert.equal(dayStatus(log, "2026-12-20", today), "met");
  assert.equal(dayStatus(log, today, today), "open");
  assert.equal(dayStatus(log, "2026-12-22", today), "empty");
  assert.equal(dayStatus(buildLog({}), today, today), "open");
});

test("chi tiết ngày gộp log và attempts, ngày cũ không có số thẻ ôn", () => {
  const d15 = dayInfo(log, "2026-12-15");
  assert.equal(d15.reviewed, 30);
  assert.equal(d15.newWords, 2);
  assert.deepEqual(d15.parts.part5, { n: 2, correct: 1 });
  const d12 = dayInfo(log, "2026-12-12");
  assert.equal(d12.reviewed, null);
  assert.equal(d12.graded.n, 1);
  assert.equal(d12.graded.sum, 6);
  assert.equal(dayInfo(log, "2026-12-13").activity, 1);
});

test("tổng tháng và đợt bỏ gần nhất", () => {
  assert.deepEqual(monthSummary(log, today), { met: 2, partial: 3, missed: 4, counted: 9 });
  assert.deepEqual(lastMissRun(log, today), { start: "2026-12-17", end: "2026-12-19", length: 3, endsYesterday: false });
  const yesterdayOff = buildLog({ days: { "2026-12-19": { reviewed: 1 } } });
  assert.equal(lastMissRun(yesterdayOff, today).endsYesterday, true);
  assert.equal(lastMissRun(buildLog({}), today), null);
});

test("nhịp lộ trình", () => {
  const base = { first: "2026-12-01", today: "2026-12-11", examDate: "2027-01-10", goal: 400 };
  const many = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [`v-${i}`, {}]));
  assert.deepEqual(pace({ ...base, cards: many }), { learned: 150, target: 110, behind: -40, need: 9 });
  const few = { "v-1": {}, "g-1": {} };
  assert.equal(pace({ ...base, cards: few }).behind, 109);
  assert.equal(pace({ cards: {}, first: null, today: "2027-01-09", examDate: "2027-01-10", goal: 10 }).need, 10);
});


const jabs = JSON.parse(readFileSync(new URL("../content/jabs.json", import.meta.url), "utf8"));
const calm = { behind: 0, need: 5 };

test("jabs.json có đúng 100 câu, chỉ dùng chỗ trống hợp với tình huống", () => {
  assert.equal(Object.values(jabs).flat().length, 100);
  for (const [kind, lines] of Object.entries(jabs)) {
    for (const line of lines) {
      const used = [...line.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
      assert.ok(used.every((v) => (JAB_VARS[kind] || []).includes(v)), `${kind}: ${line}`);
    }
  }
});

test("chọn tình huống theo thứ tự ưu tiên", () => {
  const at = (days) => buildLog({ days });
  const kind = (log, left = 0, pace = calm) => jabSituation({ log, today, left, pace }).kind;
  assert.equal(kind(at({ "2026-12-18": { reviewed: 5 } }), 40), "missedMany");
  assert.equal(jabSituation({ log: at({ "2026-12-18": { reviewed: 5 } }), today, left: 0, pace: calm }).missed, 2);
  assert.equal(kind(at({ "2026-12-19": { reviewed: 5 } }), 40), "missed1");
  assert.equal(kind(at({ "2026-12-20": { reviewed: 5 } }), 40), "backlog");
  assert.equal(kind(at({ "2026-12-20": { reviewed: 5 }, [today]: { reviewed: 2 } }), 4), "halfCards");
  assert.equal(kind(at({ "2026-12-20": { reviewed: 5 }, [today]: { reviewed: 2, cleared: true } }), 0), "halfPractice");
  assert.equal(kind(at({ "2026-12-20": { reviewed: 5 } }), 4, { behind: 25, need: 9 }), "behind");
  assert.equal(kind(at({ "2026-12-20": { reviewed: 5 } }), 4), "openedIdle");
  assert.equal(kind(at({ [today]: { reviewed: 2, drilled: 8, cleared: true } }), 0), "done");
});

test("câu kháy giữ nguyên trong ngày và điền số thật", () => {
  const sit = { kind: "backlog", due: 42 };
  const a = pickJab(jabs, sit, today);
  assert.equal(a.text, pickJab(jabs, sit, today).text);
  assert.match(a.text, /42/);
  assert.doesNotMatch(a.text, /\{/);
  const days = ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"];
  assert.ok(new Set(days.map((d) => pickJab(jabs, sit, d).text)).size > 1);
});

test("nudgeFor: đủ dữ liệu như script 20:00 dùng", () => {
  const config = { NEW_PER_DAY: 10, EXAM_DATE: "2027-06-01", VOCAB_GOAL: 1500 };
  const deck = [{ id: "v-a" }, { id: "v-b" }];
  const met = nudgeFor({ cards: { "v-a": { due: "2026-12-30", introduced: "2026-12-01" }, "v-b": { due: "2026-12-30" } }, attempts: { x: { part: "part5", ts: ts(today), correct: true } }, days: { [today]: { reviewed: 2, cleared: true } }, deck, today, config, jabs });
  assert.equal(met.kind, "done");
  const idle = nudgeFor({ cards: { "v-a": { due: today, introduced: "2026-12-20" } }, attempts: {}, days: { "2026-12-20": { reviewed: 3 } }, deck, today, config, jabs });
  assert.equal(idle.kind, "openedIdle");
  assert.doesNotMatch(idle.text, /\{/);
});

const tips = JSON.parse(readFileSync(new URL("../content/tips.json", import.meta.url), "utf8"));
const hookDeck = [
  { id: "v-merger", kind: "vocab", front: "merger" },
  { id: "v-decline", kind: "vocab", front: "decline", common_vi: "giảm" }
];
const hookContent = { part5: Array.from({ length: 6 }, (_, i) => ({ id: `p5-${i}`, tags: ["inversion"] })) };

test("tips.json có ít nhất 20 mẹo, mỗi mẹo có câu hỏi và đáp án", () => {
  assert.ok(tips.length >= 20);
  for (const tip of tips) assert.ok(tip.q.endsWith("?") && tip.a.length > 10, tip.q);
});

test("pickHook: chỉ chọn nguồn có dữ liệu, giữ nguyên trong ngày, link đúng dạng", () => {
  const empty = pickHook({ deck: [], cards: {}, attempts: {}, content: {}, today, tips });
  assert.equal(empty.kind, "tip");
  assert.equal(empty.href, "#/quick");
  assert.ok(empty.answer);

  const cards = { "v-merger": { box: 2, due: today }, "v-decline": { box: 1, due: "2026-12-30" } };
  const attempts = Object.fromEntries(hookContent.part5.slice(0, 5).map((item, i) => [`a${i}`, { itemId: item.id, part: "part5", ts: ts("2026-12-20"), correct: i === 0 }]));
  const kinds = new Set();
  for (let d = 1; d <= 28; d++) {
    const day = `2026-12-${String(d).padStart(2, "0")}`;
    const hook = pickHook({ deck: hookDeck, cards, attempts, content: hookContent, today: day, tips, tagNames: { inversion: "đảo ngữ" } });
    assert.deepEqual(hook, pickHook({ deck: hookDeck, cards, attempts, content: hookContent, today: day, tips, tagNames: { inversion: "đảo ngữ" } }));
    kinds.add(hook.kind);
    if (hook.kind === "nearly") assert.equal(hook.href, "#/review/v-merger");
    if (hook.kind === "polysemy") assert.match(hook.text, /'decline' không phải 'giảm'/);
    if (hook.kind === "weak") { assert.equal(hook.href, "#/reading/part5/inversion"); assert.match(hook.text, /4\/5 câu dạng đảo ngữ/); }
  }
  assert.deepEqual([...kinds].sort(), ["nearly", "polysemy", "tip", "weak"]);
});
