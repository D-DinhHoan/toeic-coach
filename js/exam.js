import { LESSONS } from "./quick.js";
import { scriptFor } from "./speech.js";

export const RANGES = { part1: [1, 6], part2: [7, 31], part3: [32, 70], part4: [71, 100], part5: [101, 130], part6: [131, 146], part7: [147, 200] };
export const MINUTES = { part1: 3, part2: 11, part3: 18, part4: 13, part5: 10, part6: 10, part7: 55 };
export const LISTENING = ["part1", "part2", "part3", "part4"];
export const CAUSES = { vocab: "Không biết từ", grammar: "Hiểu sai ngữ pháp", listen: "Nghe không kịp", read: "Đọc không hiểu", time: "Hết giờ hoặc đoán", slip: "Nhầm lẫn" };
export const UNITS = ["e01", "e02", "e03", "e04", "e05", "e06", "e07", "e08"].map((id, i) => ({ id, title: `Đề ${i + 1}` }));
export const UNIT = { part1: 3, part2: 14, part3: 18, part4: 15, part5: 15, part6: 8, part7: 27 };
export const READING_MINUTES = 37.5;
export const PACE = { part5: 300, part6: 300, part7: 1650 };
const NARRATOR = "M";
export const STUDIO = {
  W: { af_heart: "Nữ Mỹ", bf_isabella: "Nữ Anh" },
  M: { am_fenrir: "Nam Mỹ", bm_fable: "Nam Anh" }
};
export const SOUND_CHECK = [{ speaker: "W", text: "This is a sound check. Can you hear me clearly?", pause: 400 }, { speaker: "M", text: "Yes, I can hear you very well.", pause: 0 }];
export const LISTENING_END = [{ speaker: NARRATOR, text: "This is the end of the Listening test. Turn to Part 5.", pause: 0 }];
const TALKS = { Conversation: "conversation", Voicemail: "telephone message", Announcement: "announcement", Meeting: "excerpt from a meeting", "News report": "news report", Speech: "speech" };
const WEAK_PART = { min: 3, rate: 0.7 };
const WEAK_FIXED = 2;

let last = 0;
const UNIT_RANGES = Object.fromEntries(Object.entries(UNIT).map(([part, size]) => [part, [last + 1, last += size]]));
export const partOf = (n, exam) => {
  const [ranges, size] = exam?.source === "app" ? [UNIT_RANGES, exam.units.length] : [RANGES, 1];
  return Object.keys(ranges).find((part) => n <= ranges[part][1] * size);
};
export function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n) => String(n).padStart(2, "0");
  return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}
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

export function fullPair(exams) {
  const lastDone = (id) => Math.max(0, ...Object.values(exams).filter((x) => x.units?.includes(id)).map((x) => x.submittedAt));
  return UNITS.map((u) => ({ ...u, at: lastDone(u.id) })).sort((x, y) => x.at - y.at || y.id.localeCompare(x.id)).slice(0, 2).sort((x, y) => x.id.localeCompare(y.id));
}

const docCount = (item) => item.docs?.length || 1;

export function examItems(...units) {
  let n = 0;
  return Object.keys(UNIT).flatMap((part) => units.flatMap((unit) => unit[part]).sort((x, y) => docCount(x) - docCount(y)).map((item, i) => ({ item, part, opens: i === 0, questions: (item.questions || [item]).map((q) => ({ ...q, part, n: ++n })) })));
}

export function newRoomDraft(items, { units, title, readingOnly = false, repeat = false }, now = Date.now()) {
  const questions = items.filter((x) => !readingOnly || !LISTENING.includes(x.part)).flatMap((x) => x.questions);
  return {
    id: `x-${now.toString(36)}`, source: "app", title: repeat ? `${title}, làm lại` : title, units, repeat, interrupted: false,
    numbers: questions.map((q) => q.n), key: questions.map((q) => "ABCD"[q.answer]).join(""), answers: "-".repeat(questions.length),
    seconds: { part5: 0, part6: 0, part7: 0 }, cur: questions[0].n, heard: false, startedAt: now, endsAt: readingOnly ? now + READING_MINUTES * units.length * 60000 : null
  };
}

export function examScript({ item, part, opens, questions }) {
  const say = (text, pause = 700) => ({ speaker: NARRATOR, text, pause });
  const [first, final] = [questions[0].n, questions.at(-1).n];
  const intro = opens ? [say(`Part ${part.slice(-1)}.`, 1200)] : [];
  const wait = (lines, pause) => lines.map((line, i) => ({ ...line, pause: i === lines.length - 1 ? pause : line.pause }));
  if (part === "part1") return [...intro, say(`Number ${first}. Look at the picture.`, 1200), ...wait(item.choices.map((c, i) => ({ speaker: item.speakers[0], text: `${"ABCD"[i]}. ${c}`, pause: 700 })), 5000)];
  if (part === "part2") return [...intro, say(`Number ${first}.`), ...wait(scriptFor(item), 5000)];
  const people = item.speakers.length > 2 ? " with three speakers" : "";
  return [...intro, say(`Questions ${first} through ${final} refer to the following ${TALKS[item.label] || "talk"}${people}.`, 1200), ...wait(scriptFor(item), 1500),
    ...questions.flatMap((q) => [{ ...say(`Number ${q.n}.`, 300), n: q.n }, { ...say(q.prompt, 8000), n: q.n }])];
}

export function skipTo(lines, at, blanks, resting) {
  if (!blanks) return lines.length;
  const asked = lines[at].n;
  if (!asked) return resting && at === lines.length - 1 ? lines.length : null;
  const next = lines.findIndex((line) => line.n > asked);
  return next < 0 ? lines.length : next;
}

export function submitDraft(draft, device, now = Date.now()) {
  const { title, numbers, answers, startedAt, endsAt } = draft;
  const done = { title, numbers, answers, startedAt, submittedAt: Math.min(now, endsAt), device };
  if (draft.source !== "app") return { source: "sheet", ...done, key: null, review: {}, words: [] };
  const { units, key, repeat, interrupted } = draft;
  const seconds = Object.fromEntries(Object.entries(draft.seconds).map(([part, s]) => [part, Math.round(s)]));
  return { source: "app", ...done, units, key, seconds, repeat, interrupted };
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

export function grade(exam) {
  const { numbers, answers, key } = exam;
  const parts = {};
  const wrong = [];
  numbers.forEach((n, i) => {
    if (key[i] === "-") return;
    const part = partOf(n, exam);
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

function appSpots({ numbers, answers, key }, questions) {
  const stats = {};
  for (const q of questions) {
    const i = numbers.indexOf(q.n);
    if (i < 0) continue;
    for (const tag of q.tags) {
      const s = (stats[tag] ||= { tag, total: 0, wrong: 0, parts: {} });
      s.total += 1;
      if (answers[i] === key[i]) continue;
      s.wrong += 1;
      s.parts[q.part] = (s.parts[q.part] || 0) + 1;
    }
  }
  return Object.values(stats).filter((s) => s.total >= WEAK_PART.min && 1 - s.wrong / s.total < WEAK_PART.rate).sort((x, y) => y.wrong - x.wrong).slice(0, 3)
    .map(({ tag, total, wrong, parts }) => {
      const part = Object.entries(parts).sort((x, y) => y[1] - x[1])[0][0];
      return { kind: "tag", tag, wrong, total, part, href: lessonHref(part, tag) };
    });
}

export function weakSpots(exam, { parts, wrong } = grade(exam), questions) {
  if (exam.source === "app" && questions) return appSpots(exam, questions);
  const review = exam.review || {};
  const tags = tally(wrong, (w) => review[w.n]?.tag).slice(0, 2).map(({ id, wrong: n, part }) => ({ kind: "tag", tag: id, wrong: n, part, href: lessonHref(part, id) }));
  const causes = tally(wrong, (w) => review[w.n]?.cause).slice(0, 1).map(({ id, wrong: n, part }) => ({ kind: "cause", cause: id, wrong: n, part, href: causeHref(id, part) }));
  if (tags.length || causes.length) return [...tags, ...causes];
  return parts.filter((p) => p.total >= WEAK_PART.min && p.correct / p.total < WEAK_PART.rate)
    .map((p) => ({ kind: "part", part: p.part, wrong: p.total - p.correct, total: p.total, href: lessonHref(p.part) }))
    .sort((x, y) => y.wrong - x.wrong).slice(0, 3);
}

export function examReport(exam, { day, tagNames = {}, questions }) {
  const g = grade(exam);
  const label = (tag) => (tag === "unknown" ? "không rõ" : tagNames[tag] || tag || "chưa chữa");
  const rate = ({ correct, total }) => (total ? `${correct}/${total} (${Math.round((correct / total) * 100)}%)` : "–");
  const spot = { tag: (s) => `Dạng ${label(s.tag)}`, cause: (s) => CAUSES[s.cause], part: (s) => partTitle(s.part) };
  const spots = weakSpots(exam, g, questions);
  const app = exam.source === "app";
  const find = (n) => questions?.find((q) => q.n === n);
  const pace = (part) => (app && exam.seconds[part] ? ` ${clock(exam.seconds[part] * 1000)} / ${clock(PACE[part] * exam.units.length * 1000)} |` : app ? " – |" : "");
  const wrongRow = (w) => (app
    ? `| ${w.n} | ${partTitle(w.part)} | ${w.picked} | ${w.answer} | ${find(w.n)?.tags.map(label).join(", ") || "–"} | ${find(w.n)?.id || "–"} |`
    : `| ${w.n} | ${partTitle(w.part)} | ${w.picked} | ${w.answer} | ${label(exam.review?.[w.n]?.tag)} | ${CAUSES[exam.review?.[w.n]?.cause] || "chưa chữa"} |`);
  return [
    `# Kết quả thi thử · ${exam.title} · ${day}`, "",
    `- Đúng: **${rate(g)}** · bỏ trống ${g.blank}`,
    `- Listening ${rate(g.listening)} · Reading ${rate(g.reading)}`,
    `- Thời gian làm: ${Math.round((exam.submittedAt - exam.startedAt) / 60000)} phút${exam.interrupted ? ", Listening có ngắt quãng" : ""}`, "",
    `| Part | Đúng | Bỏ trống |${app ? " Thời gian / mốc |" : ""}`, `|---|---|---|${app ? "---|" : ""}`,
    ...g.parts.map((p) => `| ${partTitle(p.part)} | ${rate(p)} | ${p.blank} |${pace(p.part)}`), "",
    "## Cần củng cố", "",
    ...(spots.length ? spots.map((s, i) => `${i + 1}. ${spot[s.kind](s)}: sai ${s.wrong} câu`) : ["Chưa thấy phần nào yếu rõ."]), "",
    "## Câu sai", "",
    `| Câu | Part | Chọn | Đúng | Dạng câu | ${app ? "Mã câu" : "Vì sao"} |`, "|---|---|---|---|---|---|",
    ...g.wrong.map(wrongRow), "",
    ...(app ? [] : [`Từ chưa biết: ${exam.words?.join(", ") || "chưa ghi"}`, ""]),
    "---",
    app ? `Gửi file này cho Claude. Câu hỏi nằm ở ${exam.units.map((id) => `content/exams/${id}.json`).join(" và ")}, tra theo mã câu.` : "Gửi file này cho Claude, kèm ảnh chụp các câu sai nếu muốn giải thích kỹ từng câu."
  ].join("\n");
}
