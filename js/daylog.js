import { addDays } from "./srs.js";
import { todayIso } from "./state.js";
import { grade, answered } from "./exam.js";

export const COUNTERS = ["reviewed", "drilled", "drillMissed"];
const GRADED = ["translate", "writing"];
const dayOf = (ts) => todayIso(new Date(ts));
const blank = () => ({ reviewed: null, newWords: 0, drilled: 0, drillMissed: 0, cleared: false, logged: false, parts: {}, graded: { n: 0, sum: 0 }, attempts: 0, touched: 0, exams: [] });

export function addToDay(record = {}, delta) {
  const next = { ...record };
  for (const key of COUNTERS) if (delta[key]) next[key] = (next[key] || 0) + delta[key];
  if (delta.cleared) next.cleared = true;
  return next;
}

export function buildLog({ days = {}, attempts = {}, cards = {}, exams = {} }) {
  const byDay = {};
  const at = (iso) => (byDay[iso] ||= blank());
  for (const [iso, rec] of Object.entries(days)) {
    if (!COUNTERS.some((k) => rec[k]) && !rec.cleared) continue;
    const d = at(iso);
    d.logged = true;
    d.reviewed = rec.reviewed || 0;
    d.drilled = rec.drilled || 0;
    d.drillMissed = rec.drillMissed || 0;
    d.cleared = Boolean(rec.cleared);
  }
  for (const card of Object.values(cards)) {
    if (card.introduced) at(card.introduced).newWords += 1;
    if (card.lastReview) at(card.lastReview).touched += 1;
  }
  for (const a of Object.values(attempts)) {
    if (!a.ts) continue;
    const d = at(dayOf(a.ts));
    d.attempts += 1;
    if (GRADED.includes(a.part)) {
      if (a.status === "done" && a.ai) { d.graded.n += 1; d.graded.sum += (a.ai.vocab + a.ai.grammar + a.ai.context) / 3; }
      continue;
    }
    const p = (d.parts[a.part] ||= { n: 0, correct: 0 });
    p.n += 1;
    if (a.correct) p.correct += 1;
  }
  for (const x of Object.values(exams)) {
    const n = answered(x.answers);
    if (n) at(dayOf(x.submittedAt)).exams.push({ title: x.title, n, ...(x.key && grade(x)) });
  }
  for (const d of Object.values(byDay)) d.activity = (d.reviewed ?? d.touched) + d.newWords + d.drilled + d.attempts + d.exams.reduce((sum, x) => sum + x.n, 0);
  const first = Object.keys(byDay).filter((iso) => byDay[iso].activity > 0).sort()[0] || null;
  return { byDay, first };
}

export function dayInfo(log, iso) {
  return log.byDay[iso] || blank();
}

export function dayStatus(log, iso, today) {
  if (iso > today || !log.first || iso < log.first) return iso === today ? "open" : "empty";
  const d = dayInfo(log, iso);
  if (d.cleared && d.attempts + d.drilled + d.exams.length > 0) return "met";
  if (iso === today) return "open";
  return d.activity > 0 ? "partial" : "missed";
}

export function monthSummary(log, today, year = Number(today.slice(0, 4)), month = Number(today.slice(5, 7))) {
  const out = { met: 0, partial: 0, missed: 0, counted: 0 };
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  for (let iso = start; iso.slice(0, 7) === start.slice(0, 7) && iso <= today; iso = addDays(iso, 1)) {
    const s = dayStatus(log, iso, today);
    if (s in out) { out[s] += 1; out.counted += 1; }
  }
  return out;
}

export function lastMissRun(log, today) {
  let end = null;
  let length = 0;
  for (let iso = addDays(today, -1); log.first && iso >= log.first; iso = addDays(iso, -1)) {
    const missed = dayStatus(log, iso, today) === "missed";
    if (missed && !end) end = iso;
    if (missed) length += 1;
    else if (end) break;
  }
  return end ? { start: addDays(end, -(length - 1)), end, length, endsYesterday: end === addDays(today, -1) } : null;
}

export function pace({ cards, first, today, examDate, goal }) {
  const learned = Object.keys(cards).filter((id) => id.startsWith("v-")).length;
  const span = (iso) => Math.round((new Date(`${iso}T00:00:00Z`) - new Date(`${first || today}T00:00:00Z`)) / 86400000);
  const total = Math.max(1, span(examDate));
  const target = Math.round((goal * Math.min(total, span(today) + 1)) / total);
  const left = Math.max(1, span(examDate) - span(today));
  return { learned, target, behind: target - learned, need: Math.max(0, Math.ceil((goal - learned) / left)) };
}
