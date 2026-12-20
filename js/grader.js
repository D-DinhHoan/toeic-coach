export const ERROR_TAGS = ["vocab", "polysemy", "voice", "disguised-opener", "causative", "conditional", "scope", "structure"];

export const LEARNER_WEAKNESSES = [
  "thiếu từ vựng công sở TOEIC",
  "chọn nghĩa đời thường thay vì nghĩa công sở (meet = đáp ứng, board = hội đồng quản trị, decline = sụt giảm, recall = thu hồi, firm = công ty)",
  "nhầm chủ động/bị động với 'be' (is considering = đang cân nhắc, không phải 'được cân nhắc'; is expected to = được dự kiến)",
  "không nhận ra cấu trúc đầu câu: Were it not for, Had + S + V3, Should you, Provided that, Given, Following, have sth done, điều kiện loại 3",
  "đọc sai phạm vi của and / by + thời gian (= chậm nhất) / much"
];

const SCORE = { type: "number", minimum: 0, maximum: 10 };
export const VERDICTS = ["dung", "gan_dung", "sai"];
const VERDICT_CAP = { dung: 10, gan_dung: 7, sai: 4 };
const UNKNOWN_PENALTY = 2.5;

export const GRADE_SCHEMA = {
  type: "object",
  properties: {
    errors: {
      type: "array",
      items: {
        type: "object",
        properties: {
          span: { type: "string" },
          learner: { type: "string" },
          tag: { type: "string", enum: ERROR_TAGS },
          explain_vi: { type: "string" }
        },
        required: ["span", "learner", "tag", "explain_vi"]
      }
    },
    verdict: { type: "string", enum: VERDICTS },
    vocab: SCORE,
    grammar: SCORE,
    context: SCORE,
    tip_vi: { type: "string" }
  },
  required: ["errors", "verdict", "vocab", "grammar", "context", "tip_vi"]
};

const WORD = /\p{L}[\p{L}'’-]*/gu;
const words = (text) => (text || "").match(WORD) || [];

export function findUnknowns(answer, { en, reference_vi = "" }) {
  const english = words(en).map((w) => w.toLowerCase());
  const inEnglish = new Set(english);
  const inReference = new Set(words(reference_vi).map((w) => w.toLowerCase()));
  const found = new Set();
  for (const match of answer.matchAll(/(\p{L}[\p{L}'’-]*)\s*\(?\s*\?/gu)) {
    const word = match[1].toLowerCase();
    if (inEnglish.has(word)) found.add(word);
  }
  for (const word of words(answer)) {
    const lower = word.toLowerCase();
    if (lower.length >= 3 && /^[a-z'’-]+$/.test(lower) && inEnglish.has(lower) && !inReference.has(lower)) found.add(lower);
  }
  return english.filter((w, i) => found.has(w) && english.indexOf(w) === i);
}

const EXAMPLES = `Ví dụ 1
Câu gốc: Could you send me a copy of the invoice, please?
Bản dịch chuẩn: Anh/chị gửi giúp tôi một bản sao hóa đơn được không ạ?
Học viên: Bạn có thể gửi tôi 1 cái bản sao của (invoice?) không?
Từ học viên chưa biết: invoice
Kết quả: {"errors":[{"span":"invoice","learner":"(invoice?)","tag":"vocab","explain_vi":"invoice = hóa đơn, nên cả cụm là 'bản sao hóa đơn'. Từ này rất hay gặp trong TOEIC."}],"verdict":"gan_dung","vocab":6,"grammar":9,"context":7,"tip_vi":"Gặp invoice, receipt, bill thì nghĩ ngay tới giấy tờ thanh toán."}

Ví dụ 2
Câu gốc: The board approved the budget for next year.
Bản dịch chuẩn: Hội đồng quản trị đã duyệt ngân sách cho năm sau.
Học viên: Cái bảng đã chấp nhận ngân sách cho năm sau.
Từ học viên chưa biết: (không có)
Kết quả: {"errors":[{"span":"board","learner":"Cái bảng","tag":"polysemy","explain_vi":"Trong công sở, board = hội đồng quản trị, không phải cái bảng. Cái bảng không thể duyệt ngân sách."}],"verdict":"sai","vocab":4,"grammar":8,"context":3,"tip_vi":"Board đứng làm chủ ngữ và tự làm việc (approve, decide) thì là hội đồng quản trị."}

Ví dụ 3
Câu gốc: We are going to open a new branch in Da Nang next month.
Bản dịch chuẩn: Chúng tôi sẽ mở chi nhánh mới ở Đà Nẵng vào tháng sau.
Học viên: Chúng tôi sẽ mở một chi nhánh mới ở Đà Nẵng vào tháng tới.
Từ học viên chưa biết: (không có)
Kết quả: {"errors":[],"verdict":"dung","vocab":10,"grammar":10,"context":10,"tip_vi":""}`;

export function buildPrompt(item, answer, unknowns = []) {
  return `Bạn là giáo viên TOEIC chấm bài dịch Anh → Việt của một học viên B1. Chấm kỹ, ngắn gọn, không khen.

Quy ước của học viên:
- Dấu ? đặt sau một từ, hoặc (từ?), nghĩa là học viên KHÔNG BIẾT từ đó. Đó không phải câu hỏi.
- Từ tiếng Anh để nguyên trong bản dịch cũng có nghĩa là chưa biết.

Học viên này hay mắc các lỗi sau, hãy soi kỹ:
${LEARNER_WEAKNESSES.map((w) => `- ${w}`).join("\n")}

Cách chấm:
1. Đi qua từng ý của câu gốc, so với bản dịch của học viên. Chỉ báo lỗi khi học viên thật sự dịch sai, bỏ sót, hoặc chưa biết ý đó. Ý nào học viên dịch đúng (dù khác chữ với bản chuẩn) thì KHÔNG báo lỗi.
2. Mỗi lỗi: span = từ hoặc cụm TIẾNG ANH trích nguyên văn từ câu gốc; learner = phần học viên viết cho ý đó (để rỗng nếu bỏ trống); tag; explain_vi = nghĩa đúng và vì sao, tối đa 2 câu, viết trọn câu. Trong explain_vi và tip_vi không dùng dấu ngoặc kép, nếu cần trích thì dùng dấu nháy đơn.
3. Mỗi từ trong danh sách "chưa biết" phải thành một lỗi, explain_vi nêu nghĩa của từ đó trong câu.
4. verdict: "dung" = đúng ý chính (lỗi nhỏ vẫn được); "gan_dung" = đúng khung câu nhưng sai hoặc thiếu từ quan trọng; "sai" = sai nghĩa chính.
5. Điểm thang 10: vocab (hiểu đúng từ), grammar (hiểu đúng cấu trúc: chủ động/bị động, thì, mệnh đề), context (chọn đúng nghĩa công sở, cả câu hợp lý). Mỗi từ quan trọng chưa biết hoặc dịch sai trừ khoảng 2–3 điểm vocab.
6. tip_vi: một mẹo ngắn để lần sau không sai; để rỗng nếu không có lỗi. Viết tiếng Việt, giọng bạn học thân thiện.

${EXAMPLES}

Bài cần chấm
Câu gốc: ${item.en}
Bản dịch chuẩn: ${item.reference_vi}
Học viên: ${answer}
Từ học viên chưa biết: ${unknowns.length ? unknowns.join(", ") : "(không có)"}
Kết quả:`;
}

const clampScore = (value) => Math.round(Math.max(0, Math.min(10, Number(value))) * 10) / 10;
const quote = (span) => span.toLowerCase().replace(/[.,!?;:"“”]+/g, "").replace(/\s+/g, " ").trim();
function matchesReference(learner, reference) {
  const syllables = learner.split(" ").filter(Boolean);
  if (!syllables.length) return false;
  if (syllables.length < 3) return ` ${reference} `.includes(` ${learner} `);
  const known = new Set(reference.split(" "));
  return syllables.filter((s) => known.has(s)).length / syllables.length >= 0.75;
}
const finish = (text) => (/(là|như|:|,)$/u.test(text.trim()) ? `${text.trim()} (xem bản dịch chuẩn ở trên).` : text.trim());

export function parseGrade(text, item = {}, unknowns = []) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if (!["vocab", "grammar", "context"].every((key) => Number.isFinite(Number(data[key])))) return null;
  if (!VERDICTS.includes(data.verdict) || !Array.isArray(data.errors)) return null;
  const sentence = quote(item.en || "");
  const reference = quote(item.reference_vi || "");
  const errors = data.errors
    .filter((e) => e && typeof e.span === "string" && typeof e.explain_vi === "string" && quote(e.span) && sentence.includes(quote(e.span)))
    .filter((e) => typeof e.learner !== "string" || !matchesReference(quote(e.learner), reference))
    .map((e) => ({ span: e.span.trim(), learner: typeof e.learner === "string" ? e.learner.trim() : "", tag: ERROR_TAGS.includes(e.tag) ? e.tag : "structure", explain_vi: finish(e.explain_vi) }));
  for (const word of unknowns) {
    if (!errors.some((e) => quote(e.span).split(" ").includes(word))) {
      errors.push({ span: word, learner: "", tag: "vocab", explain_vi: "Bạn chưa biết từ này. Xem nghĩa trong bản dịch chuẩn ở trên." });
    }
  }
  const verdict = unknowns.length && data.verdict === "dung" ? "gan_dung" : data.verdict;
  const cap = VERDICT_CAP[verdict];
  const vocabCap = Math.max(0, 10 - UNKNOWN_PENALTY * unknowns.length);
  return {
    verdict,
    vocab: Math.min(clampScore(data.vocab), cap, vocabCap),
    grammar: Math.min(clampScore(data.grammar), cap),
    context: Math.min(clampScore(data.context), cap),
    errors,
    tip_vi: typeof data.tip_vi === "string" ? data.tip_vi.trim() : ""
  };
}

async function generate(prompt, { url, model, fetchImpl, timeoutMs, format = GRADE_SCHEMA }) {
  const response = await fetchImpl(`${url}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ model, prompt, stream: false, think: false, format, keep_alive: "30m", options: { temperature: 0.2 } })
  });
  if (!response.ok) throw new Error(`ollama ${response.status}`);
  return (await response.json()).response;
}

export async function gradeTranslation(item, answer, { url, model, fetchImpl = fetch, timeoutMs = 120000 } = {}) {
  const unknowns = findUnknowns(answer, item);
  const prompt = buildPrompt(item, answer, unknowns);
  for (let attempt = 0; attempt < 2; attempt++) {
    let text;
    try {
      text = await generate(prompt, { url, model, fetchImpl, timeoutMs });
    } catch (error) {
      return { status: "pending", offline: true, reason: `Chưa gọi được AI trên máy (${error.message}).` };
    }
    const ai = parseGrade(text, item, unknowns);
    if (ai) return { status: "done", ai };
  }
  return { status: "pending", reason: "AI trả kết quả sai khuôn hai lần, để lần sau chấm lại." };
}

export const WRITING_TAGS = ["vocab", "structure", "voice", "tense", "article", "spelling", "task"];

export const WRITING_SCHEMA = {
  type: "object",
  properties: {
    checks: { type: "array", items: { type: "boolean" } },
    errors: {
      type: "array",
      items: {
        type: "object",
        properties: {
          span: { type: "string" },
          fix: { type: "string" },
          tag: { type: "string", enum: WRITING_TAGS },
          explain_vi: { type: "string" }
        },
        required: ["span", "fix", "tag", "explain_vi"]
      }
    },
    verdict: { type: "string", enum: VERDICTS },
    vocab: SCORE,
    grammar: SCORE,
    context: SCORE,
    tip_vi: { type: "string" }
  },
  required: ["checks", "errors", "verdict", "vocab", "grammar", "context", "tip_vi"]
};

const SHORT_CAP = 6;
const MISSING_PENALTY = 3;
export const countWords = (text) => words(text).length;

export function missingWords(answer, required = []) {
  const text = ` ${(answer || "").toLowerCase().replace(/[^\p{L}'’ ]+/gu, " ").replace(/\s+/g, " ")} `;
  return required.filter((phrase) => {
    const parts = phrase.toLowerCase().split(/\s+/).map((w) => (w.length <= 3 ? `${w}(?= )` : `${w.length > 4 ? w.replace(/(e|es|s|ed|ing)$/, "") : w}[\\p{L}'’]*`));
    return !new RegExp(` ${parts.join(" ")}`, "u").test(text);
  });
}

const WRITING_EXAMPLES = `Ví dụ 1
Đề: Write ONE sentence about the situation. Use BOTH words. Tình huống: Hai đồng nghiệp xem lại tài liệu trước giờ gặp khách. Từ bắt buộc: review, before
Yêu cầu của đề:
1. Write one complete sentence that matches the situation
Học viên viết: She review the contract before meeting.
Kết quả: {"checks":[true],"errors":[{"span":"She review","fix":"She reviews / They are reviewing","tag":"structure","explain_vi":"Chủ ngữ số ít she thì động từ thêm s, và cảnh đang diễn ra nên tự nhiên hơn là hiện tại tiếp diễn."},{"span":"before meeting","fix":"before the meeting","tag":"article","explain_vi":"Cuộc họp cụ thể nên cần mạo từ the."}],"verdict":"gan_dung","vocab":8,"grammar":5,"context":8,"tip_vi":"Viết xong đọc lại chủ ngữ và động từ: he, she, it thì động từ có s."}

Ví dụ 2
Đề: Write ONE sentence about the situation. Use BOTH words. Tình huống: Một nhóm nhân viên đang tham dự buổi đào tạo. Từ bắt buộc: attend, training
Yêu cầu của đề:
1. Write one complete sentence that matches the situation
Học viên viết: Many employees are attending a training session about the new software.
Kết quả: {"checks":[true],"errors":[],"verdict":"dung","vocab":10,"grammar":10,"context":10,"tip_vi":""}`;

export function buildWritingPrompt(item, answer, missing = []) {
  const count = countWords(answer);
  const task = [
    `Đề: ${item.prompt}`,
    item.situation_vi ? `Tình huống: ${item.situation_vi}` : "",
    item.words ? `Từ bắt buộc: ${item.words.join(", ")}` : "",
    item.source ? `E-mail cần trả lời:\n${item.source}` : "",
    item.kind === "sentence" ? "" : `Số từ tối thiểu: ${item.minWords}. Bài học viên có ${count} từ.`,
    `Yêu cầu của đề:\n${(item.checklist || []).map((c, i) => `${i + 1}. ${c}`).join("\n")}`
  ].filter(Boolean).join("\n");
  return `Bạn là giáo viên TOEIC chấm bài VIẾT tiếng Anh của một học viên B1 người Việt. Chấm kỹ, ngắn gọn, không khen.

Học viên này hay mắc: thiếu từ vựng công sở, nhầm chủ động/bị động, quên s/es sau he/she/it, quên mạo từ a/the, dùng sai thì.

Cách chấm:
0. checks: với từng yêu cầu của đề theo đúng thứ tự, ghi true nếu bài đã làm yêu cầu đó (viết sai ngữ pháp vẫn tính là đã làm), false nếu chưa làm.
1. Chỉ báo lỗi thật: sai ngữ pháp, sai từ, sai chính tả, thiếu mạo từ, sai thì, câu khó hiểu, hoặc chưa làm đủ yêu cầu của đề. Viết khác bài mẫu nhưng đúng thì KHÔNG phải lỗi.
2. Mỗi lỗi: span = phần học viên viết sai, trích NGUYÊN VĂN từ bài của học viên; fix = cách viết đúng bằng tiếng Anh; tag; explain_vi = quy tắc đúng, tối đa 2 câu, viết trọn câu, không dùng dấu ngoặc kép (cần trích thì dùng nháy đơn). Không chắc lý do thì chỉ cần nói cách viết đúng, đừng bịa quy tắc.
3. Tối đa 6 lỗi, ưu tiên lỗi làm người đọc hiểu sai hoặc khựng lại. tag: vocab = dùng sai từ; structure = sai cấu trúc câu, chia động từ, số ít số nhiều; tense = sai thì; article = thiếu hoặc thừa a/an/the; spelling = sai chính tả; voice = chủ động/bị động.
4. verdict: "dung" = làm đủ yêu cầu, chỉ còn lỗi nhỏ; "gan_dung" = làm đủ hoặc gần đủ yêu cầu nhưng còn lỗi làm người đọc khựng lại; "sai" = lạc đề hoặc khó hiểu.
5. Điểm thang 10: vocab (dùng từ đúng, đúng văn phong công sở), grammar (ngữ pháp, chính tả, mạo từ), context (làm đúng và đủ yêu cầu của đề).
6. tip_vi: một mẹo ngắn để lần sau viết tốt hơn; để rỗng nếu không có lỗi. Viết tiếng Việt, giọng bạn học thân thiện.

${WRITING_EXAMPLES}

Bài cần chấm
${task}
Bài mẫu tham khảo (học viên không cần viết giống): ${item.sample_en}
Học viên viết: ${answer}
Kết quả:`;
}

export function parseWritingGrade(text, item = {}, answer = "", missing = []) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if (!["vocab", "grammar", "context"].every((key) => Number.isFinite(Number(data[key])))) return null;
  if (!VERDICTS.includes(data.verdict) || !Array.isArray(data.errors)) return null;
  const written = quote(answer);
  const errors = data.errors
    .filter((e) => e && typeof e.span === "string" && typeof e.explain_vi === "string" && quote(e.span) && written.includes(quote(e.span)))
    .filter((e) => typeof e.fix !== "string" || quote(e.fix) !== quote(e.span))
    .slice(0, 6)
    .map((e) => ({ span: e.span.trim(), fix: typeof e.fix === "string" ? e.fix.trim() : "", tag: WRITING_TAGS.includes(e.tag) ? e.tag : "structure", explain_vi: finish(e.explain_vi) }));
  const checklist = item.checklist || [];
  const unmet = checklist.filter((_, i) => !Array.isArray(data.checks) || data.checks[i] === false);
  for (const requirement of unmet) {
    errors.push({ span: "", fix: requirement, tag: "task", explain_vi: "Bài chưa làm yêu cầu này của đề. Xem bài mẫu để biết cách viết phần đó." });
  }
  for (const word of missing) {
    errors.push({ span: "", fix: word, tag: "task", explain_vi: `Đề yêu cầu dùng từ ${word} nhưng bài chưa có. Được đổi dạng từ, ví dụ thêm s, ed, ing.` });
  }
  const short = item.kind !== "sentence" && item.minWords && countWords(answer) < item.minWords;
  const metShare = checklist.length ? (checklist.length - unmet.length) / checklist.length : 1;
  const verdict = metShare < 0.5 ? "sai"
    : (missing.length || short || unmet.length) && data.verdict === "dung" ? "gan_dung"
    : !unmet.length && data.verdict === "sai" ? "gan_dung"
    : data.verdict;
  const cap = VERDICT_CAP[verdict];
  const taskCap = Math.max(0, Math.min(10 - MISSING_PENALTY * missing.length, short ? SHORT_CAP : 10, Math.round(10 * metShare)));
  const taskFloor = verdict === "sai" ? 0 : Math.min(taskCap, cap, 5);
  return {
    verdict,
    vocab: Math.min(clampScore(data.vocab), cap),
    grammar: Math.min(clampScore(data.grammar), cap),
    context: Math.max(taskFloor, Math.min(clampScore(data.context), cap, taskCap)),
    errors,
    tip_vi: typeof data.tip_vi === "string" ? data.tip_vi.trim() : ""
  };
}

export async function gradeWriting(item, answer, { url, model, fetchImpl = fetch, timeoutMs = 180000 } = {}) {
  const missing = item.words ? missingWords(answer, item.words) : [];
  const prompt = buildWritingPrompt(item, answer, missing);
  for (let attempt = 0; attempt < 2; attempt++) {
    let text;
    try {
      text = await generate(prompt, { url, model, fetchImpl, timeoutMs, format: WRITING_SCHEMA });
    } catch (error) {
      return { status: "pending", offline: true, reason: `Chưa gọi được AI trên máy (${error.message}).` };
    }
    const ai = parseWritingGrade(text, item, answer, missing);
    if (ai) return { status: "done", ai };
  }
  return { status: "pending", reason: "AI trả kết quả sai khuôn hai lần, để lần sau chấm lại." };
}

export const gradeAnswer = (item, answer, options) =>
  item.part === "writing" ? gradeWriting(item, answer, options) : gradeTranslation({ en: item.en, reference_vi: item.reference_vi }, answer, options);

export async function warmUp({ url, model, fetchImpl = fetch } = {}) {
  try {
    const response = await fetchImpl(`${url}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(180000),
      body: JSON.stringify({ model, prompt: "", keep_alive: "30m" })
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function isOllamaReady({ url, fetchImpl = fetch } = {}) {
  try {
    const response = await fetchImpl(`${url}/api/tags`, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}
