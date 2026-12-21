import { buildSession } from "./srs.js";
import { latestByItem } from "./practice.js";

export const LESSONS = {
  part5: { section: "reading", title: "Part 5", size: "10 câu", minutes: 5 },
  part6: { section: "reading", title: "Part 6", size: "2 đoạn", minutes: 6 },
  part7: { section: "reading", title: "Part 7", size: "2 bài", minutes: 8 },
  part2: { section: "listening", title: "Part 2", size: "10 câu", minutes: 5 },
  part3: { section: "listening", title: "Part 3", size: "2 hội thoại", minutes: 6 },
  part4: { section: "listening", title: "Part 4", size: "2 bài nói", minutes: 6 }
};
const WEAK_MIN_WRONG = 3;
const WEAK_MIN_RATE = 0.4;

export function tagIndex(content) {
  const index = {};
  for (const part of Object.keys(LESSONS)) {
    for (const item of content[part] || []) {
      for (const q of item.questions || [item]) index[q.id] = { part, tags: q.tags || [] };
    }
  }
  return index;
}

const quizAttempts = (attempts) => Object.fromEntries(Object.entries(attempts).filter(([, a]) => a.part in LESSONS));

export function weakestTag(attempts, index) {
  const stats = {};
  for (const a of Object.values(latestByItem(quizAttempts(attempts)))) {
    for (const tag of index[a.itemId]?.tags || []) {
      const s = (stats[tag] ||= { tag, total: 0, wrong: 0, parts: {} });
      s.total += 1;
      if (!a.correct) {
        s.wrong += 1;
        s.parts[a.part] = (s.parts[a.part] || 0) + 1;
      }
    }
  }
  const weak = Object.values(stats)
    .filter((s) => s.wrong >= WEAK_MIN_WRONG && s.wrong / s.total >= WEAK_MIN_RATE)
    .sort((x, y) => y.wrong - x.wrong || y.wrong / y.total - x.wrong / x.total)[0];
  if (!weak) return null;
  const part = Object.entries(weak.parts).sort((x, y) => y[1] - x[1])[0][0];
  return { tag: weak.tag, wrong: weak.wrong, total: weak.total, part };
}

export function leastPracticed(attempts) {
  const quiz = Object.values(quizAttempts(attempts));
  const last = quiz.reduce((latest, a) => (!latest || a.ts > latest.ts ? a : latest), null);
  const section = last && LESSONS[last.part].section === "reading" ? "listening" : "reading";
  const count = (part) => quiz.filter((a) => a.part === part).length;
  return Object.keys(LESSONS)
    .filter((part) => LESSONS[part].section === section)
    .reduce((best, part) => (count(part) < count(best) ? part : best));
}

export function pickNext({ deck, cards, attempts, content, today, newPerDay }) {
  const session = buildSession(deck, cards, today, newPerDay);
  const due = session.filter((entry) => cards[entry.id]).length;
  const review = { href: "#/review", cards: session.length, minutes: Math.max(2, Math.round(session.length * 0.4)) };
  if (due) return { kind: "due", due, ...review };
  if (session.length) return { kind: "new", ...review };
  const weak = weakestTag(attempts, tagIndex(content));
  if (weak) return { kind: "weak", ...weak, href: `#/${LESSONS[weak.part].section}/${weak.part}/${weak.tag}`, minutes: LESSONS[weak.part].minutes };
  const part = leastPracticed(attempts);
  return { kind: "part", part, href: `#/${LESSONS[part].section}/${part}`, minutes: LESSONS[part].minutes };
}
