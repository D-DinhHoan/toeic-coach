import { ERROR_TAGS, countWords, missingWords } from "./grader.js";

export const QUIZ_TAGS = [...ERROR_TAGS, "insert", "detail", "inference", "purpose", "wh", "yesno", "request", "statement", "choice", "gist", "next", "implied", "photo"];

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

const filled = (value) => typeof value === "string" && value.trim() !== "";
const distinct = (list, n) => Array.isArray(list) && list.length === n && new Set(list).size === n && list.every(filled);
const tagged = (tags) => Array.isArray(tags) && tags.length > 0 && tags.every((tag) => QUIZ_TAGS.includes(tag));

export function checkListening(data) {
  const problems = [];
  const seen = new Set();
  const once = (id, at) => {
    if (seen.has(id)) problems.push(`${at}: trùng id ${id}`);
    seen.add(id);
  };
  const part2 = Array.isArray(data?.part2) ? data.part2 : [];
  if (!part2.length) problems.push("part2: không phải danh sách");
  part2.forEach((q, index) => {
    const at = `part2[${index}]`;
    once(q.id, at);
    if (!q.id?.startsWith("l2-") || q.part !== "part2") problems.push(`${at}: id hoặc part sai`);
    for (const field of ["question", "question_vi", "explain_vi"]) if (!filled(q[field])) problems.push(`${at}: thiếu ${field}`);
    if (!distinct(q.choices, 3) || !distinct(q.choices_vi, 3)) problems.push(`${at}: cần 3 câu trả lời khác nhau kèm bản dịch`);
    if (![0, 1, 2].includes(q.answer)) problems.push(`${at}: answer phải từ 0 đến 2`);
    if (!Array.isArray(q.speakers) || q.speakers.length !== 2) problems.push(`${at}: cần 2 người nói`);
    if (!tagged(q.tags)) problems.push(`${at}: tags lạ`);
  });
  for (const [part, voices] of [["part3", [2, 3]], ["part4", [1, 1]]]) {
    const list = Array.isArray(data?.[part]) ? data[part] : [];
    if (!list.length) problems.push(`${part}: không phải danh sách`);
    list.forEach((t, index) => {
      const at = `${part}[${index}]`;
      once(t.id, at);
      if (!t.id?.startsWith(`l${part.slice(-1)}-`) || t.part !== part) problems.push(`${at}: id hoặc part sai`);
      const lines = Array.isArray(t.lines) ? t.lines : [];
      if (!lines.length || lines.some((l) => !filled(l.text) || !filled(l.vi) || !t.speakers?.includes(l.speaker))) problems.push(`${at}: lời thoại thiếu text, vi hoặc người nói`);
      const count = new Set(lines.map((l) => l.speaker)).size;
      if (count < voices[0] || count > voices[1] || t.speakers?.length !== count) problems.push(`${at}: số người nói phải từ ${voices[0]} đến ${voices[1]}`);
      const questions = Array.isArray(t.questions) ? t.questions : [];
      if (questions.length !== 3) problems.push(`${at}: cần đúng 3 câu hỏi`);
      questions.forEach((q, n) => {
        const qa = `${at}.questions[${n}]`;
        if (q.id !== `${t.id}-${n + 1}`) problems.push(`${qa}: id phải là ${t.id}-${n + 1}`);
        for (const field of ["prompt", "explain_vi", "translation_vi"]) if (!filled(q[field])) problems.push(`${qa}: thiếu ${field}`);
        if (!distinct(q.choices, 4)) problems.push(`${qa}: choices phải là 4 đáp án khác nhau`);
        if (![0, 1, 2, 3].includes(q.answer)) problems.push(`${qa}: answer phải từ 0 đến 3`);
        if (!tagged(q.tags)) problems.push(`${qa}: tags lạ`);
      });
    });
  }
  return problems;
}

export function checkExam(unit, sizes) {
  const problems = [...checkListening(unit), ...checkQuestions(unit.part5, "part5"), ...checkPassages(unit.part6, "part6"), ...checkPassages(unit.part7, "part7")];
  unit.part1.forEach((q, index) => {
    const at = `part1[${index}]`;
    if (!q.id?.startsWith("l1-") || q.part !== "part1") problems.push(`${at}: id hoặc part sai`);
    if (!filled(q.img) || !filled(q.explain_vi) || q.speakers?.length !== 1) problems.push(`${at}: thiếu ảnh, giải thích hoặc người đọc`);
    if (!distinct(q.choices, 4) || !distinct(q.choices_vi, 4)) problems.push(`${at}: cần 4 câu tả khác nhau kèm bản dịch`);
    if (![0, 1, 2, 3].includes(q.answer) || !tagged(q.tags)) problems.push(`${at}: answer hoặc tags sai`);
  });
  for (const [part, size] of Object.entries(sizes)) {
    const count = unit[part].reduce((sum, item) => sum + (item.questions?.length || 1), 0);
    if (count !== size) problems.push(`${part}: có ${count} câu, cần ${size}`);
  }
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

const WRITING_KINDS = { sentence: 10, email: 4, opinion: 4 };

export function checkWriting(list) {
  if (!Array.isArray(list)) return ["writing: không phải danh sách"];
  const problems = [];
  const seen = new Set();
  list.forEach((w, index) => {
    const at = `writing[${index}]`;
    if (!w.id?.startsWith("w-") || w.part !== "writing") problems.push(`${at}: id hoặc part sai`);
    if (seen.has(w.id)) problems.push(`${at}: trùng id ${w.id}`);
    seen.add(w.id);
    if (!(w.kind in WRITING_KINDS)) problems.push(`${at}: kind lạ`);
    for (const field of ["level", "prompt", "task_vi", "sample_en", "note_vi"]) if (!filled(w[field])) problems.push(`${at}: thiếu ${field}`);
    if (w.kind === "sentence" && (!filled(w.situation_vi) || !Array.isArray(w.words) || w.words.length !== 2)) problems.push(`${at}: viết câu cần tình huống và đúng 2 từ`);
    if (w.kind === "sentence" && missingWords(w.sample_en, w.words || []).length) problems.push(`${at}: bài mẫu chưa dùng đủ từ`);
    if (w.kind === "email" && !filled(w.source)) problems.push(`${at}: thiếu e-mail cần trả lời`);
    if (!Array.isArray(w.checklist) || !w.checklist.length || !w.checklist.every(filled)) problems.push(`${at}: thiếu checklist yêu cầu`);
    if (!Number.isInteger(w.minWords) || countWords(w.sample_en) < w.minWords) problems.push(`${at}: bài mẫu ngắn hơn minWords`);
  });
  for (const [kind, count] of Object.entries(WRITING_KINDS)) {
    if (list.filter((w) => w.kind === kind).length !== count) problems.push(`writing: cần ${count} đề ${kind}`);
  }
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
  const [vocab, grammar, part5, part6, part7, translate, listening, writing, jabs, tips] = await Promise.all(["vocab", "grammar", "part5", "part6", "part7", "translate", "listening", "writing", "jabs", "tips"].map((name) => fetchImpl(`content/${name}.json`).then((r) => r.json())));
  return { vocab, grammar, part5, part6, part7, translate, writing, jabs, tips, ...listening, deck: toDeck(vocab, grammar) };
}
