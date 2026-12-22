import { LESSONS } from "./quick.js";

export const RANGES = { part1: [1, 6], part2: [7, 31], part3: [32, 70], part4: [71, 100], part5: [101, 130], part6: [131, 146], part7: [147, 200] };
export const MINUTES = { part1: 3, part2: 11, part3: 18, part4: 13, part5: 10, part6: 10, part7: 55 };
export const LISTENING = ["part1", "part2", "part3", "part4"];
export const CAUSES = { vocab: "Không biết từ", grammar: "Hiểu sai ngữ pháp", listen: "Nghe không kịp", read: "Đọc không hiểu", time: "Hết giờ hoặc đoán", slip: "Nhầm lẫn" };
const WEAK_PART = { min: 3, rate: 0.7 };
const WEAK_FIXED = 2;

export const partOf = (n) => Object.keys(RANGES).find((part) => n <= RANGES[part][1]);
export const partTitle = (part) => `Part ${part.slice(-1)}`;
export const choicesFor = (n) => (partOf(n) === "part2" ? ["A", "B", "C"] : ["A", "B", "C", "D"]);
export const causesFor = (part) => Object.keys(CAUSES).filter((c) => !(LISTENING.includes(part) ? ["grammar", "read"] : ["listen"]).includes(c));
export const answered = (answers) => answers.replace(/-/g, "").length;
export const setAt = (text, i, letter) => text.slice(0, i) + letter + text.slice(i + 1);
export const byNewest = (exams) => Object.entries(exams).sort(([, x], [, y]) => y.submittedAt - x.submittedAt);

export function newDraft({ title, parts, minutes }, now = Date.now()) {
  const numbers = Object.keys(RANGES).filter((p) => parts.includes(p)).flatMap((p) => Array.from({ length: RANGES[p][1] - RANGES[p][0] + 1 }, (_, i) => RANGES[p][0] + i));
  return { id: `x-${now.toString(36)}`, title, numbers, answers: "-".repeat(numbers.length), startedAt: now, endsAt: now + minutes * 60000 };
}

export function submitDraft({ title, numbers, answers, startedAt, endsAt }, device, now = Date.now()) {
  return { source: "sheet", title, numbers, answers, key: null, review: {}, words: [], startedAt, submittedAt: Math.min(now, endsAt), device };
}

export function parseKey(text, numbers) {
  const pairs = new Map([...text.matchAll(/(\d{1,3})[\s.):–-]*\(?([A-D])(?!\p{L})/giu)].map(([, n, letter]) => [Number(n), letter.toUpperCase()]));
  const run = pairs.size ? "" : (text.toUpperCase().match(/(?<!\p{L})[A-D?]+(?!\p{L})/gu) || []).join("");
  const relative = pairs.size && Math.max(...pairs.keys()) <= numbers.length && [...pairs.keys()].some((n) => !numbers.includes(n));
  const key = numbers.map((n, i) => {
    const letter = pairs.size ? pairs.get(relative ? i + 1 : n) : run[i];
    return choicesFor(n).includes(letter) ? letter : "-";
  }).join("");
  return { key, extra: Math.max(0, run.length - numbers.length) };
}

export const missing = ({ numbers }, key) => numbers.filter((_, i) => key[i] === "-");

export function grade({ numbers, answers, key }) {
  const parts = {};
  const wrong = [];
  numbers.forEach((n, i) => {
    if (key[i] === "-") return;
    const part = partOf(n);
    const p = (parts[part] ||= { part, total: 0, correct: 0, blank: 0 });
    p.total += 1;
    if (answers[i] === key[i]) p.correct += 1;
    else if (answers[i] === "-") p.blank += 1;
    else wrong.push({ n, part, picked: answers[i], answer: key[i] });
  });
  const sum = (list) => list.reduce((t, p) => ({ total: t.total + p.total, correct: t.correct + p.correct, blank: t.blank + p.blank }), { total: 0, correct: 0, blank: 0 });
  const list = Object.values(parts);
  return { ...sum(list), parts: list, listening: sum(list.filter((p) => LISTENING.includes(p.part))), reading: sum(list.filter((p) => !LISTENING.includes(p.part))), wrong };
}

export const isFixed = (exam, { n, part }) => {
  const r = exam.review?.[n];
  return Boolean(r?.cause && (part === "part1" || r.tag));
};

export function previous(exams, id) {
  const now = exams[id];
  const same = byNewest(exams).find(([key, x]) => key !== id && x.key && x.submittedAt < now.submittedAt && x.source === now.source && String(x.numbers) === String(now.numbers));
  return same ? grade(same[1]) : null;
}

const lessonHref = (part, tag) => (LESSONS[part] ? `#/${LESSONS[part].section}/${part}${tag ? `/${tag}` : ""}` : null);

function causeHref(cause, part) {
  if (cause === "vocab") return "#/review";
  if (cause === "listen") return lessonHref(part) || lessonHref("part2");
  return { grammar: lessonHref("part5", "structure"), read: lessonHref("part7"), time: lessonHref("part5") }[cause] || null;
}

function tally(list, keyOf) {
  const out = {};
  for (const w of list) {
    const id = keyOf(w);
    if (!id || id === "unknown") continue;
    const t = (out[id] ||= { id, wrong: 0, parts: {} });
    t.wrong += 1;
    t.parts[w.part] = (t.parts[w.part] || 0) + 1;
  }
  return Object.values(out).filter((t) => t.wrong >= WEAK_FIXED).sort((x, y) => y.wrong - x.wrong)
    .map((t) => ({ ...t, part: Object.entries(t.parts).sort((x, y) => y[1] - x[1])[0][0] }));
}

export function weakSpots(exam, { parts, wrong } = grade(exam)) {
  const review = exam.review || {};
  const tags = tally(wrong, (w) => review[w.n]?.tag).slice(0, 2).map(({ id, wrong: n, part }) => ({ kind: "tag", tag: id, wrong: n, part, href: lessonHref(part, id) }));
  const causes = tally(wrong, (w) => review[w.n]?.cause).slice(0, 1).map(({ id, wrong: n, part }) => ({ kind: "cause", cause: id, wrong: n, part, href: causeHref(id, part) }));
  if (tags.length || causes.length) return [...tags, ...causes];
  return parts.filter((p) => p.total >= WEAK_PART.min && p.correct / p.total < WEAK_PART.rate)
    .map((p) => ({ kind: "part", part: p.part, wrong: p.total - p.correct, total: p.total, href: lessonHref(p.part) }))
    .sort((x, y) => y.wrong - x.wrong).slice(0, 3);
}

export function examReport(exam, { day, tagNames = {} }) {
  const g = grade(exam);
  const label = (tag) => (tag === "unknown" ? "không rõ" : tagNames[tag] || tag || "chưa chữa");
  const rate = ({ correct, total }) => (total ? `${correct}/${total} (${Math.round((correct / total) * 100)}%)` : "–");
  const spot = { tag: (s) => `Dạng ${label(s.tag)}`, cause: (s) => CAUSES[s.cause], part: (s) => partTitle(s.part) };
  const spots = weakSpots(exam, g);
  return [
    `# Kết quả thi thử · ${exam.title} · ${day}`, "",
    `- Đúng: **${rate(g)}** · bỏ trống ${g.blank}`,
    `- Listening ${rate(g.listening)} · Reading ${rate(g.reading)}`,
    `- Thời gian làm: ${Math.round((exam.submittedAt - exam.startedAt) / 60000)} phút`, "",
    "| Part | Đúng | Bỏ trống |", "|---|---|---|",
    ...g.parts.map((p) => `| ${partTitle(p.part)} | ${rate(p)} | ${p.blank} |`), "",
    "## Cần củng cố", "",
    ...(spots.length ? spots.map((s, i) => `${i + 1}. ${spot[s.kind](s)}: sai ${s.wrong} câu`) : ["Chưa thấy phần nào yếu rõ."]), "",
    "## Câu sai", "",
    "| Câu | Part | Chọn | Đúng | Dạng câu | Vì sao |", "|---|---|---|---|---|---|",
    ...g.wrong.map((w) => `| ${w.n} | ${partTitle(w.part)} | ${w.picked} | ${w.answer} | ${label(exam.review?.[w.n]?.tag)} | ${CAUSES[exam.review?.[w.n]?.cause] || "chưa chữa"} |`), "",
    `Từ chưa biết: ${exam.words?.join(", ") || "chưa ghi"}`, "",
    "---",
    "Gửi file này cho Claude, kèm ảnh chụp các câu sai nếu muốn giải thích kỹ từng câu."
  ].join("\n");
}
