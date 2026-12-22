import { addDays } from "./srs.js";
import { todayIso } from "./state.js";
import { LESSONS, tagIndex } from "./quick.js";
import { latestByItem } from "./practice.js";
import { TOPICS, LESSON_SIZE, topicStats, topicOf } from "./grammar.js";

export const SCORES = [["vocab", "Từ vựng"], ["grammar", "Ngữ pháp"], ["context", "Ứng biến"]];
const PART_ORDER = ["part2", "part3", "part4", "part5", "part6", "part7"];
const dayOf = (ts) => todayIso(new Date(ts));
const round1 = (n) => Math.round(n * 10) / 10;
const mean = (list, key) => round1(list.reduce((sum, a) => sum + a.ai[key], 0) / list.length);
const graded = (attempts, part = "translate") => Object.values(attempts).filter((a) => a.part === part && a.status === "done" && a.ai).sort((x, y) => x.ts - y.ts);

export function weekStart(iso) {
  const day = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return addDays(iso, -((day + 6) % 7));
}

export function weeklyScores(attempts, baseline) {
  const weeks = {};
  for (const a of graded(attempts)) (weeks[weekStart(dayOf(a.ts))] ||= []).push(a);
  return [
    { week: null, ...baseline, n: 0 },
    ...Object.entries(weeks).sort(([x], [y]) => x.localeCompare(y)).map(([week, list]) => ({ week, ...Object.fromEntries(SCORES.map(([k]) => [k, mean(list, k)])), n: list.length }))
  ];
}

export function currentScores(attempts, recent = 10) {
  const list = graded(attempts).slice(-recent);
  return list.length ? { ...Object.fromEntries(SCORES.map(([k]) => [k, mean(list, k)])), n: list.length } : null;
}

export function partRates(attempts) {
  const all = Object.values(attempts);
  return PART_ORDER.map((part) => {
    const mine = all.filter((a) => a.part === part);
    const correct = mine.filter((a) => a.correct).length;
    return { part, title: LESSONS[part].title, section: LESSONS[part].section, answered: mine.length, correct, rate: mine.length ? Math.round((correct / mine.length) * 100) : null };
  });
}

export function topTags(attempts, content, limit = 5) {
  const index = tagIndex(content);
  const counts = {};
  const bump = (tag) => { counts[tag] = (counts[tag] || 0) + 1; };
  for (const a of Object.values(attempts)) {
    if (a.part in LESSONS && a.correct === false) (index[a.itemId]?.tags || []).forEach(bump);
    if (a.ai?.errors) a.ai.errors.forEach((e) => bump(e.tag));
  }
  return Object.entries(counts).sort((x, y) => y[1] - x[1]).slice(0, limit).map(([tag, count]) => ({ tag, count }));
}

export function boxCounts(cards) {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const [id, card] of Object.entries(cards)) if (id.startsWith("v-")) counts[Math.min(5, card.box ?? 0)] += 1;
  return { counts, mastered: counts[3] + counts[4] + counts[5] };
}

export function studyDays(attempts, cards) {
  const days = new Set(Object.values(attempts).map((a) => dayOf(a.ts)));
  for (const card of Object.values(cards)) [card.introduced, card.lastReview].filter(Boolean).forEach((d) => days.add(d));
  return days.size;
}

function itemText(content) {
  const text = {};
  for (const q of content.part5 || []) text[q.id] = q.prompt;
  for (const q of content.part2 || []) text[q.id] = q.question;
  for (const part of ["part3", "part4", "part6", "part7"]) {
    for (const p of content[part] || []) p.questions.forEach((q, i) => { text[q.id] = q.prompt || `${p.docs?.[0]?.label || p.id}, chỗ trống ${i + 1}`; });
  }
  for (const t of content.translate || []) text[t.id] = t.en;
  for (const w of content.writing || []) text[w.id] = w.words ? `Viết câu với ${w.words.join(" / ")}` : w.prompt;
  return text;
}

export function recentErrors(attempts, content, limit = 10) {
  const text = itemText(content);
  const index = tagIndex(content);
  const out = [];
  for (const a of Object.values(attempts)) {
    if (a.part in LESSONS && a.correct === false) {
      out.push({ ts: a.ts, part: a.part, itemId: a.itemId, text: text[a.itemId] || a.itemId, detail: `chọn "${a.answerText}"`, tags: index[a.itemId]?.tags || [] });
    } else if (a.ai?.errors?.length) {
      const detail = a.ai.errors.map((e) => (a.part === "writing" ? `${e.span || "(thiếu)"} → ${e.fix}` : `${e.span}${e.learner ? ` (bạn viết: ${e.learner})` : " (chưa dịch)"}`)).join("; ");
      out.push({ ts: a.ts, part: a.part, itemId: a.itemId, text: text[a.itemId] || a.itemId, detail, tags: [...new Set(a.ai.errors.map((e) => e.tag))] });
    }
  }
  return out.sort((x, y) => y.ts - x.ts).slice(0, limit);
}

const PART_VI = { grammar: "Ngữ pháp", translate: "Dịch câu", writing: "Viết" };
export const partName = (part) => LESSONS[part]?.title || PART_VI[part] || part;
const cell = (text) => String(text).replace(/\|/g, "\\|").replace(/\n/g, " ");

export function grammarRates(attempts) {
  const stats = topicStats(attempts);
  const wrong = Object.values(latestByItem(attempts)).filter((a) => a.part === "grammar" && !a.correct);
  return TOPICS.filter((t) => stats[t.id].done).map((t) => ({ ...t, ...stats[t.id], missed: wrong.filter((a) => topicOf(a.itemId) === t.id) }));
}

export function buildReport({ attempts, cards, content, baseline, goal, today, days = 0, tagNames = {} }) {
  const label = (tag) => tagNames[tag] || tag;
  const boxes = boxCounts(cards);
  const weeks = weeklyScores(attempts, baseline);
  const now = currentScores(attempts);
  const tr = graded(attempts);
  const lines = [
    `# Báo cáo TOEIC Coach · ${today}`,
    "",
    `- Số ngày học: **${Math.max(days, studyDays(attempts, cards))}**`,
    `- Từ đã thuộc (hộp ≥ 3): **${boxes.mastered} / ${goal}**`,
    `- Bài dịch đã chấm: ${tr.length} · bài viết đã chấm: ${graded(attempts, "writing").length}`,
    "",
    "## Thẻ theo hộp",
    "",
    "| Hộp | 0 | 1 | 2 | 3 | 4 | 5 |",
    "|---|---|---|---|---|---|---|",
    `| Số từ | ${boxes.counts.join(" | ")} |`,
    "",
    "## 3 cột điểm (thang 10, từ bài dịch AI chấm)",
    "",
    "| Tuần | Từ vựng | Ngữ pháp | Ứng biến | Số bài |",
    "|---|---|---|---|---|",
    ...weeks.map((w) => `| ${w.week ? `từ ${w.week}` : "Gốc (bài test 19/12)"} | ${w.vocab} | ${w.grammar} | ${w.context} | ${w.n || "–"} |`),
    "",
    now ? `Hiện tại (TB ${now.n} bài gần nhất): Từ vựng ${now.vocab} · Ngữ pháp ${now.grammar} · Ứng biến ${now.context}.` : "Chưa có bài dịch nào được AI chấm, điểm vẫn là điểm gốc.",
    "",
    "## Tỉ lệ đúng theo Part",
    "",
    "| Part | Đã làm | Đúng | Tỉ lệ |",
    "|---|---|---|---|",
    ...partRates(attempts).map((p) => `| ${p.title} (${p.section === "reading" ? "Reading" : "Listening"}) | ${p.answered} | ${p.correct} | ${p.rate == null ? "–" : `${p.rate}%`} |`),
    "",
    "## Ngữ pháp theo chủ điểm",
    "",
    ...(grammarRates(attempts).length ? [
      `| Chủ điểm | Đã làm (/${LESSON_SIZE}) | Đúng lần gần nhất | Đang sai |`,
      "|---|---|---|---|",
      ...grammarRates(attempts).map((t) => `| ${t.title}: ${t.sub} | ${t.done} | ${t.correct}${t.mastered ? " (đã nắm)" : ""} | ${t.missed.map((a) => `${a.itemId}: "${cell(a.answerText)}"`).join("; ") || "–"} |`)
    ] : ["Chưa làm câu nào."]),
    "",
    "## Top lỗi hay mắc",
    "",
    ...(topTags(attempts, content).map((t, i) => `${i + 1}. ${label(t.tag)} (\`${t.tag}\`): ${t.count} lần`).join("\n") || "Chưa có lỗi nào được ghi lại.").split("\n"),
    "",
    "## 10 lỗi gần nhất",
    "",
    "| Ngày | Phần | Câu | Lỗi | Dạng |",
    "|---|---|---|---|---|",
    ...recentErrors(attempts, content).map((e) => `| ${dayOf(e.ts)} | ${partName(e.part)} | ${cell(e.text)} | ${cell(e.detail)} | ${e.tags.map(label).join(", ")} |`),
    "",
    "---",
    "Gửi file này cho Claude để soạn bài tiếp theo nhắm vào các lỗi ở trên."
  ];
  return lines.join("\n");
}
