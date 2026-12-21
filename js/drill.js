import { addDays } from "./srs.js";
import { shuffle, buildChoices } from "./review.js";

export const DRILL_SIZE = 8;
const POOL_TOP = 16;

const weakFirst = (cards) => (a, b) => (cards[a.id].box ?? 0) - (cards[b.id].box ?? 0) || (cards[b.id].lapses ?? 0) - (cards[a.id].lapses ?? 0);

export function buildDrill(deck, cards, seen = new Set(), rng = Math.random) {
  const pool = deck.filter((entry) => entry.kind === "vocab" && cards[entry.id]);
  const take = (list, n) => shuffle([...list].sort(weakFirst(cards)).slice(0, Math.max(n, POOL_TOP)), rng).slice(0, n);
  const fresh = take(pool.filter((entry) => !seen.has(entry.id)), DRILL_SIZE);
  return [...fresh, ...take(pool.filter((entry) => seen.has(entry.id)), DRILL_SIZE - fresh.length)];
}

const stem = (word) => (word.length > 4 ? word.replace(/(e|es|s|ed|ing|y)$/, "") : word);

export function findCloze(entry) {
  const parts = entry.word.toLowerCase().split(/\s+/).map(stem);
  const tokens = [...entry.example.matchAll(/\p{L}[\p{L}'’-]*/gu)];
  for (let i = 0; i + parts.length <= tokens.length; i++) {
    const run = tokens.slice(i, i + parts.length);
    if (run.every((t, k) => t[0].toLowerCase().startsWith(parts[k]) && t[0].length <= parts[k].length + 4)) {
      const start = run[0].index;
      const end = run.at(-1).index + run.at(-1)[0].length;
      return { before: entry.example.slice(0, start), answer: entry.example.slice(start, end), after: entry.example.slice(end) };
    }
  }
  return null;
}

export const MODES = ["listen", "type", "cloze"];

export function pickMode(entry, { canSpeak, prefer, rng = Math.random }) {
  const modes = ["type", ...(canSpeak ? ["listen"] : []), ...(findCloze(entry) ? ["cloze"] : [])];
  return modes.includes(prefer) ? prefer : modes[Math.floor(rng() * modes.length)];
}

const normalize = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z'’ -]+/g, " ").replace(/\s+/g, " ").trim();

function withinOneEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

export function checkTyped(input, answer, base = answer) {
  const typed = normalize(input);
  const right = normalize(answer);
  if (!typed) return { ok: false };
  if (typed === right) return { ok: true };
  if (typed === normalize(base)) return { ok: true, wrongForm: true };
  if (right.length >= 5 && withinOneEdit(typed, right)) return { ok: true, typo: true };
  return { ok: false };
}

export const missedCard = (card, today) => ({ ...card, box: Math.max(0, (card.box ?? 0) - 1), due: addDays(today, 1) });

export function meaningChoices(entry, deck, rng = Math.random) {
  if (entry.common_vi) return buildChoices(entry, deck, rng);
  const others = deck.filter((e) => e.kind === "vocab" && e.id !== entry.id && e.office_vi !== entry.office_vi);
  const samePos = others.filter((e) => e.pos === entry.pos);
  const decoys = shuffle(samePos.length >= 3 ? samePos : others, rng).slice(0, 3).map((e) => ({ text: e.office_vi, kind: "wrong" }));
  return shuffle([{ text: entry.office_vi, kind: "right" }, ...decoys], rng);
}
