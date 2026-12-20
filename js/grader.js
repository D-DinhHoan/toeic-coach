export const ERROR_TAGS = ["vocab", "polysemy", "voice", "disguised-opener", "causative", "conditional", "scope", "structure"];

export const LEARNER_WEAKNESSES = [
  "thiếu từ vựng công sở TOEIC",
  "chọn nghĩa đời thường thay vì nghĩa công sở (meet = đáp ứng, board = hội đồng quản trị, decline = sụt giảm, recall = thu hồi, firm = công ty)",
  "nhầm chủ động/bị động với 'be' (is considering = đang cân nhắc, không phải 'được cân nhắc'; is expected to = được dự kiến)",
  "không nhận ra cấu trúc đầu câu: Were it not for, Had + S + V3, Should you, Provided that, Given, Following, have sth done, điều kiện loại 3",
  "đọc sai phạm vi của and / by + thời gian (= chậm nhất) / much"
];

const SCORE = { type: "number", minimum: 0, maximum: 10 };

export const GRADE_SCHEMA = {
  type: "object",
  properties: {
    vocab: SCORE,
    grammar: SCORE,
    context: SCORE,
    reference_vi: { type: "string" },
    errors: {
      type: "array",
      items: {
        type: "object",
        properties: {
          span: { type: "string" },
          tag: { type: "string", enum: ERROR_TAGS },
          explain_vi: { type: "string" }
        },
        required: ["span", "tag", "explain_vi"]
      }
    },
    praise_vi: { type: "string" }
  },
  required: ["vocab", "grammar", "context", "reference_vi", "errors", "praise_vi"]
};

export function buildPrompt(item, answer) {
  return `Bạn là giáo viên TOEIC thân thiện, chấm bản dịch Anh → Việt của một học viên trình độ B1.
Học viên này hay mắc các lỗi sau, hãy chủ động soi kỹ:
${LEARNER_WEAKNESSES.map((w) => `- ${w}`).join("\n")}

Câu gốc: ${item.en}
Bản dịch tham chiếu: ${item.reference_vi}
Bản dịch của học viên: ${answer}

Chấm 3 điểm thang 10: vocab (từ vựng), grammar (hiểu đúng cấu trúc câu), context (chọn nghĩa hợp ngữ cảnh công sở).
Liệt kê từng lỗi: span là đoạn tiếng Anh bị hiểu sai, tag là một trong ${ERROR_TAGS.join(", ")}, explain_vi giải thích ngắn bằng tiếng Việt.
Bản dịch đúng ý thì errors để rỗng. praise_vi là một câu khen chỗ học viên làm tốt. Viết tiếng Việt, giọng bạn học thân thiện.`;
}

const clampScore = (value) => Math.round(Math.max(0, Math.min(10, Number(value))) * 10) / 10;

export function parseGrade(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object") return null;
  if (!["vocab", "grammar", "context"].every((key) => Number.isFinite(Number(data[key])))) return null;
  if (typeof data.reference_vi !== "string" || !Array.isArray(data.errors)) return null;
  return {
    vocab: clampScore(data.vocab),
    grammar: clampScore(data.grammar),
    context: clampScore(data.context),
    reference_vi: data.reference_vi,
    errors: data.errors
      .filter((e) => e && typeof e.span === "string" && typeof e.explain_vi === "string")
      .map((e) => ({ span: e.span, tag: ERROR_TAGS.includes(e.tag) ? e.tag : "structure", explain_vi: e.explain_vi })),
    praise_vi: typeof data.praise_vi === "string" ? data.praise_vi : ""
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
  const prompt = buildPrompt(item, answer);
  for (let attempt = 0; attempt < 2; attempt++) {
    let text;
    try {
      text = await generate(prompt, { url, model, fetchImpl, timeoutMs });
    } catch (error) {
      return { status: "pending", offline: true, reason: `Chưa gọi được AI trên máy (${error.message}).` };
    }
    const ai = parseGrade(text);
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
