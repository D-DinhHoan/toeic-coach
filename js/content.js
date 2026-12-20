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

export function checkQuestions(list, part) {
  const problems = [];
  if (!Array.isArray(list)) return [`${part}: không phải danh sách`];
  const prefix = `p${part.slice(-1)}-`;
  const seen = new Set();
  list.forEach((q, index) => {
    const at = `${part}[${index}]`;
    for (const field of ["id", "level", "prompt", "translation_vi", "explain_vi"]) {
      if (typeof q[field] !== "string" || !q[field].trim()) problems.push(`${at}: thiếu ${field}`);
    }
    if (!q.id?.startsWith(prefix)) problems.push(`${at}: id sai tiền tố`);
    if (seen.has(q.id)) problems.push(`${at}: trùng id ${q.id}`);
    seen.add(q.id);
    if (q.part !== part) problems.push(`${at}: part phải là ${part}`);
    if (!q.prompt?.includes("___")) problems.push(`${at}: prompt thiếu ___`);
    const choices = Array.isArray(q.choices) ? q.choices : [];
    if (choices.length !== 4 || new Set(choices).size !== 4 || choices.some((c) => typeof c !== "string" || !c.trim())) problems.push(`${at}: choices phải là 4 đáp án khác nhau`);
    if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) problems.push(`${at}: answer phải từ 0 đến 3`);
    if (!Array.isArray(q.tags) || !q.tags.length || q.tags.some((tag) => !ERROR_TAGS.includes(tag))) problems.push(`${at}: tags lạ`);
  });
  return problems;
}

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
  const [vocab, grammar, part5] = await Promise.all(["vocab", "grammar", "part5"].map((name) => fetchImpl(`content/${name}.json`).then((r) => r.json())));
  return { vocab, grammar, part5, deck: toDeck(vocab, grammar) };
}
