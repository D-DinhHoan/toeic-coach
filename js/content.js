import { ERROR_TAGS } from "./grader.js";

const VOCAB_FIELDS = ["id", "word", "pos", "office_vi", "example", "example_vi"];
const GRAMMAR_FIELDS = ["id", "pattern", "meaning_vi", "example", "example_vi", "trap_vi"];

function checkEntries(list, fields, prefix) {
  const problems = [];
  if (!Array.isArray(list)) return [`${prefix}: không phải danh sách`];
  const seen = new Set();
  list.forEach((entry, index) => {
    const at = `${prefix}[${index}]`;
    for (const field of fields) {
      if (typeof entry[field] !== "string" || !entry[field].trim()) problems.push(`${at}: thiếu ${field}`);
    }
    if (!entry.id?.startsWith(prefix === "vocab" ? "v-" : "g-")) problems.push(`${at}: id sai tiền tố`);
    if (seen.has(entry.id)) problems.push(`${at}: trùng id ${entry.id}`);
    seen.add(entry.id);
    if (!Array.isArray(entry.tags) || entry.tags.some((tag) => !ERROR_TAGS.includes(tag))) problems.push(`${at}: tags lạ`);
  });
  return problems;
}

export const checkVocab = (list) => checkEntries(list, VOCAB_FIELDS, "vocab");
export const checkGrammar = (list) => checkEntries(list, GRAMMAR_FIELDS, "grammar");

export function toDeck(vocab, grammar) {
  const words = vocab.map((v) => ({ ...v, kind: "vocab", front: v.word }));
  const patterns = grammar.map((g) => ({ ...g, kind: "grammar", front: g.pattern }));
  const deck = [];
  words.forEach((word, index) => {
    deck.push(word);
    if (index % 9 === 8 && patterns.length) deck.push(patterns.shift());
  });
  return [...deck, ...patterns];
}

export async function loadContent(fetchImpl = fetch) {
  const [vocab, grammar] = await Promise.all(["content/vocab.json", "content/grammar.json"].map((path) => fetchImpl(path).then((r) => r.json())));
  return { vocab, grammar, deck: toDeck(vocab, grammar) };
}
