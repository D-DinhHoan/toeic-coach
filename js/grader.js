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

async function generate(prompt, { url, model, fetchImpl, timeoutMs }) {
  const response = await fetchImpl(`${url}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({ model, prompt, stream: false, think: false, format: GRADE_SCHEMA, keep_alive: "30m", options: { temperature: 0.2 } })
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
