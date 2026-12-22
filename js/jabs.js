import { buildLog, dayInfo, dayStatus, lastMissRun, pace } from "./daylog.js";
import { buildSession } from "./srs.js";

export const JAB_VARS = { missedMany: ["missed"], backlog: ["due"], halfCards: ["due"], behind: ["behind", "need"] };

export function jabSituation({ log, today, left, pace }) {
  if (dayStatus(log, today, today) === "met") return { kind: "done" };
  const run = lastMissRun(log, today);
  if (run?.endsYesterday && run.length >= 2) return { kind: "missedMany", missed: run.length };
  if (run?.endsYesterday) return { kind: "missed1" };
  if (left >= 30) return { kind: "backlog", due: left };
  if (dayInfo(log, today).activity > 0) return left > 0 ? { kind: "halfCards", due: left } : { kind: "halfPractice" };
  if (pace.behind >= 20) return { kind: "behind", behind: pace.behind, need: pace.need };
  return { kind: "openedIdle" };
}

export function pickJab(jabs, situation, today) {
  const pool = jabs[situation.kind] || [];
  if (!pool.length) return null;
  const seed = [...`${today}${situation.kind}`].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
  return { kind: situation.kind, text: pool[seed % pool.length].replace(/\{(\w+)\}/g, (_, key) => situation[key] ?? "") };
}

export function nudgeFor({ cards, attempts, days, exams, deck, today, config, jabs, log = buildLog({ days, attempts, cards, exams }) }) {
  const left = buildSession(deck, cards, today, config.NEW_PER_DAY).length;
  const rate = pace({ cards, first: log.first, today, examDate: config.EXAM_DATE, goal: config.VOCAB_GOAL });
  return pickJab(jabs, jabSituation({ log, today, left, pace: rate }), today);
}
