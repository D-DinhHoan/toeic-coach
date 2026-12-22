import { buildSet, latestByItem } from "./practice.js";

export const GROUPS = ["Thì", "Động từ", "Nối câu", "Danh từ, từ loại"];
export const TOPICS = [
  { id: "present", group: 0, title: "Hiện tại", sub: "đơn và tiếp diễn", priority: 2 },
  { id: "past-vs-perfect", group: 0, title: "Quá khứ", sub: "quá khứ đơn và hiện tại hoàn thành", priority: 1 },
  { id: "perfect-by", group: 0, title: "By the time", sub: "quá khứ hoàn thành, tương lai hoàn thành", priority: 2 },
  { id: "future-time", group: 0, title: "Tương lai", sub: "và when, until, as soon as", priority: 2 },
  { id: "passive", group: 1, title: "Bị động", sub: "ai làm, ai được làm", priority: 1, tag: "voice" },
  { id: "causative", group: 1, title: "Have it done", sub: "nhờ, thuê người khác làm", priority: 1, tag: "causative" },
  { id: "verb-pattern", group: 1, title: "To V, V-ing", sub: "động từ đi sau động từ", priority: 1 },
  { id: "subjunctive", group: 1, title: "Recommend that", sub: "đề nghị, yêu cầu với động từ nguyên mẫu", priority: 1 },
  { id: "conditional", group: 2, title: "Điều kiện", sub: "loại 1, 2, 3 và unless", priority: 1, tag: "conditional" },
  { id: "inversion", group: 2, title: "Đảo ngữ", sub: "Had, Should, Were, Only after", priority: 1, tag: "disguised-opener" },
  { id: "openers", group: 2, title: "Given", sub: "Given, Following, Provided that", priority: 1, tag: "disguised-opener" },
  { id: "connectors", group: 2, title: "Despite", sub: "because of, although, despite", priority: 1 },
  { id: "relative", group: 3, title: "Whose", sub: "who, which, whose và dạng rút gọn", priority: 1 },
  { id: "word-form", group: 3, title: "Từ loại", sub: "danh, động, tính, trạng", priority: 2 },
  { id: "agreement", group: 3, title: "Each, every", sub: "chủ ngữ khớp động từ, few và little", priority: 2 },
  { id: "time-prep", group: 3, title: "By, until", sub: "giới từ chỉ thời gian", priority: 1 }
];
export const KINDS = ["choose", "type", "fix"];
export const LESSON_SIZE = 12;
const MASTERED_AT = 10;

export const topicOf = (itemId) => itemId.replace(/^gr-/, "").replace(/-\d+$/, "");

export function topicStats(attempts) {
  const stats = Object.fromEntries(TOPICS.map((t) => [t.id, { done: 0, correct: 0, mastered: false }]));
  for (const a of Object.values(latestByItem(attempts))) {
    const s = a.part === "grammar" && stats[topicOf(a.itemId)];
    if (!s) continue;
    s.done += 1;
    if (a.correct) s.correct += 1;
    s.mastered = s.done >= LESSON_SIZE && s.correct >= MASTERED_AT;
  }
  return stats;
}

export function suggestTopic(attempts, weak) {
  const stats = topicStats(attempts);
  const open = TOPICS.filter((t) => !stats[t.id].mastered);
  const hit = weak && open.find((t) => t.tag === weak.tag);
  if (hit) return { topic: hit, weak };
  return open.length ? { topic: open.find((t) => t.priority === 1) || open[0], weak: null } : null;
}

export function lessonForQuestion(q) {
  const tag = ["disguised-opener", "voice", "causative", "conditional"].find((t) => q.tags?.includes(t));
  if (tag !== "disguised-opener") return TOPICS.find((t) => tag && t.tag === tag) || null;
  const full = (q.prompt || "").replace("___", q.choices[q.answer]);
  const id = /^(given|following|provided|but for)\b/i.test(full) ? "openers"
    : /^(should|had|were|not only|only|rarely|never|under no|seldom|hardly|no sooner)\b/i.test(full) ? "inversion" : null;
  return TOPICS.find((t) => t.id === id) || null;
}

export function buildRun(exercises, attempts, rng = Math.random) {
  return KINDS.flatMap((kind) => buildSet(exercises.filter((q) => q.kind === kind), attempts, 2, rng));
}

export const segments = (prompt) => prompt.split(/\[(.+?)\]/).map((text, i) => ({ text, slot: i % 2 ? (i - 1) / 2 : null }));

export function plain(text) {
  return text.toLowerCase().replace(/[’‘]/g, "'").replace(/\bwon't\b/g, "will not").replace(/\b(can't|cannot)\b/g, "can not")
    .replace(/n't\b/g, " not").replace(/'ll\b/g, " will").replace(/'ve\b/g, " have").replace(/'re\b/g, " are")
    .replace(/[.,!?;:]+(?=\s|$)/g, "").replace(/\s+/g, " ").trim();
}

export function gradeExercise(q, { index, text = "" }) {
  if (q.kind === "choose") return { correct: index === q.answer, answerText: q.choices[index] };
  const match = q.accept.some((a) => plain(a) === plain(text));
  if (q.kind === "type") return { correct: match, answerText: text.trim() };
  const spot = index === q.wrong;
  return { correct: spot && match, spot, answerText: `${segments(q.prompt).find((s) => s.slot === index).text} → ${text.trim()}` };
}

export function grammarAttempt(q, verdict, device, ts = Date.now()) {
  return { id: `${ts.toString(36)}-${q.id}`, attempt: { itemId: q.id, part: "grammar", ts, device, correct: verdict.correct, answerText: verdict.answerText, status: "done" } };
}

export const loadLesson = (id) => fetch(`content/lessons/${id}.json`).then((r) => {
  if (!r.ok) throw new Error(r.status);
  return r.json();
});
