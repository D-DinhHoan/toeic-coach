import { ERROR_TAGS } from "./grader.js";

export const QUIZ_TAGS = [...ERROR_TAGS, "insert", "detail", "inference", "purpose"];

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
    if (!Array.isArray(q.tags) || !q.tags.length || q.tags.some((tag) => !QUIZ_TAGS.includes(tag))) problems.push(`${at}: tags lạ`);
  });
  return problems;
}

export function checkPassages(list, part) {
  if (!Array.isArray(list)) return [`${part}: không phải danh sách`];
  const prefix = `p${part.slice(-1)}-`;
  const problems = [];
  const seen = new Set();
  list.forEach((p, index) => {
    const at = `${part}[${index}]`;
    if (!p.id?.startsWith(prefix)) problems.push(`${at}: id sai tiền tố`);
    if (seen.has(p.id)) problems.push(`${at}: trùng id ${p.id}`);
    seen.add(p.id);
    if (p.part !== part) problems.push(`${at}: part phải là ${part}`);
    const docs = Array.isArray(p.docs) ? p.docs : [];
    if (!docs.length || docs.some((d) => !d.label?.trim() || !d.text?.trim())) problems.push(`${at}: docs thiếu label hoặc text`);
    if (!Array.isArray(p.translation_vi) || p.translation_vi.length !== docs.length || p.translation_vi.some((t) => !t?.trim())) problems.push(`${at}: translation_vi phải có một bản dịch cho mỗi văn bản`);
    const questions = Array.isArray(p.questions) ? p.questions : [];
    if (part === "part6" && questions.length !== 4) problems.push(`${at}: Part 6 phải có đúng 4 câu`);
    if (part === "part7" && (questions.length < 2 || questions.length > 5)) problems.push(`${at}: Part 7 phải có 2–5 câu`);
    const text = docs.map((d) => d.text).join("\n");
    questions.forEach((q, n) => {
      const qa = `${at}.questions[${n}]`;
      if (q.id !== `${p.id}-${n + 1}`) problems.push(`${qa}: id phải là ${p.id}-${n + 1}`);
      if (part === "part6" && !text.includes(`[${n + 1}]`)) problems.push(`${qa}: đoạn văn thiếu chỗ trống [${n + 1}]`);
      if (part === "part7" && !q.prompt?.trim()) problems.push(`${qa}: thiếu prompt`);
      for (const field of ["explain_vi", "translation_vi"]) if (typeof q[field] !== "string" || !q[field].trim()) problems.push(`${qa}: thiếu ${field}`);
      const choices = Array.isArray(q.choices) ? q.choices : [];
      if (choices.length !== 4 || new Set(choices).size !== 4 || choices.some((c) => typeof c !== "string" || !c.trim())) problems.push(`${qa}: choices phải là 4 đáp án khác nhau`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer > 3) problems.push(`${qa}: answer phải từ 0 đến 3`);
      if (!Array.isArray(q.tags) || !q.tags.length || q.tags.some((tag) => !QUIZ_TAGS.includes(tag))) problems.push(`${qa}: tags lạ`);
    });
  });
  return problems;
}

export function checkTranslations(list) {
  if (!Array.isArray(list)) return ["translate: không phải danh sách"];
  const problems = [];
  const seen = new Set();
  list.forEach((t, index) => {
    const at = `translate[${index}]`;
    for (const field of ["id", "en", "reference_vi", "note_vi"]) if (typeof t[field] !== "string" || !t[field].trim()) problems.push(`${at}: thiếu ${field}`);
    if (!t.id?.startsWith("t-")) problems.push(`${at}: id sai tiền tố`);
    if (seen.has(t.id)) problems.push(`${at}: trùng id ${t.id}`);
    seen.add(t.id);
    if (!["B1", "B2", "B2+"].includes(t.level)) problems.push(`${at}: level phải là B1, B2 hoặc B2+`);
    if (!Array.isArray(t.tags) || !t.tags.length || t.tags.some((tag) => !ERROR_TAGS.includes(tag))) problems.push(`${at}: tags lạ`);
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
  const [vocab, grammar, part5, part6, part7, translate] = await Promise.all(["vocab", "grammar", "part5", "part6", "part7", "translate"].map((name) => fetchImpl(`content/${name}.json`).then((r) => r.json())));
  return { vocab, grammar, part5, part6, part7, translate, deck: toDeck(vocab, grammar) };
}
