import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGrade, gradeTranslation, buildPrompt, warmUp, isOllamaReady, findUnknowns, missingWords, countWords, parseWritingGrade, buildWritingPrompt, gradeWriting, gradeAnswer } from "../js/grader.js";

const item = { en: "The board is considering moving the headquarters.", reference_vi: "Hội đồng quản trị đang cân nhắc chuyển trụ sở chính." };
const good = { errors: [{ span: "board", learner: "Cái bảng", tag: "polysemy", explain_vi: "hội đồng quản trị" }], verdict: "sai", vocab: 4, grammar: 3, context: 2, tip_vi: "Board làm chủ ngữ là hội đồng quản trị." };
const opts = { url: "http://ollama", model: "m" };
const reply = (body) => async () => ({ ok: true, json: async () => ({ response: typeof body === "string" ? body : JSON.stringify(body) }) });
const proposal = { en: "The proposal will be reviewed by the committee next week.", reference_vi: "Đề xuất sẽ được ủy ban xem xét vào tuần sau." };

test("a question mark after a word means the learner did not know it, not a question", () => {
  assert.deepEqual(findUnknowns("Proposal? Sẽ được xe lại committee? Vào tuần tới", proposal), ["proposal", "committee"]);
  assert.deepEqual(findUnknowns("Bạn gửi tôi bản sao của (invoice?) nhé", { en: "Send me a copy of the invoice.", reference_vi: "Gửi tôi bản sao hóa đơn." }), ["invoice"]);
});

test("english words kept as is count as unknown unless the reference keeps them too", () => {
  const item2 = { en: "The CEO will meet the committee.", reference_vi: "CEO sẽ gặp ủy ban." };
  assert.deepEqual(findUnknowns("CEO sẽ gặp committee.", item2), ["committee"]);
  assert.deepEqual(findUnknowns("CEO sẽ gặp ủy ban.", item2), []);
});

test("parseGrade clamps scores, normalises tags and needs a verdict", () => {
  const ai = parseGrade(JSON.stringify({ ...good, vocab: 14, grammar: -2, errors: [{ span: "board", learner: "", tag: "weird", explain_vi: "b" }, { span: 3 }] }), item, []);
  assert.equal(ai.vocab, 4);
  assert.equal(ai.grammar, 0);
  assert.deepEqual(ai.errors, [{ span: "board", learner: "", tag: "structure", explain_vi: "b" }]);
  assert.equal(parseGrade("not json", item, []), null);
  assert.equal(parseGrade(JSON.stringify({ ...good, verdict: "ok" }), item, []), null);
  assert.equal(parseGrade(JSON.stringify({ ...good, errors: "x" }), item, []), null);
});

test("errors must quote the english sentence, invented ones are dropped", () => {
  const ai = parseGrade(JSON.stringify({ ...good, errors: [{ span: "Vào tuần tới", learner: "Vào tuần tới", tag: "voice", explain_vi: "bịa" }, { span: "The board", learner: "Cái bảng", tag: "polysemy", explain_vi: "đúng" }] }), item, []);
  assert.deepEqual(ai.errors.map((e) => e.span), ["The board"]);
});

test("unknown words become errors, block a correct verdict and pull the vocab score down", () => {
  const lenient = { errors: [], verdict: "dung", vocab: 9, grammar: 9, context: 8, tip_vi: "" };
  const ai = parseGrade(JSON.stringify(lenient), proposal, ["proposal", "committee"]);
  assert.equal(ai.verdict, "gan_dung");
  assert.deepEqual(ai.errors.map((e) => e.span), ["proposal", "committee"]);
  assert.ok(ai.vocab <= 5, `vocab ${ai.vocab}`);
  assert.ok(Math.max(ai.vocab, ai.grammar, ai.context) <= 7);
});

test("a part the learner wrote exactly like the reference is never an error", () => {
  const hotline = { en: "Should you have any problems with the device, call our hotline.", reference_vi: "Nếu bạn gặp vấn đề gì với thiết bị, hãy gọi đường dây nóng." };
  const raw = { errors: [
    { span: "call our hotline", learner: "gọi đường dây nóng", tag: "vocab", explain_vi: "bịa" },
    { span: "have any problems with the device", learner: "có vấn đề với thiết bị", tag: "polysemy", explain_vi: "bắt bẻ" },
    { span: "have any problems with", learner: "có vấn đề với", tag: "polysemy", explain_vi: "bắt bẻ" },
    { span: "Should you", learner: "Bạn nên", tag: "disguised-opener", explain_vi: "Should you = nếu bạn, dịch là" }
  ], verdict: "gan_dung", vocab: 7, grammar: 5, context: 6, tip_vi: "" };
  const ai = parseGrade(JSON.stringify(raw), hotline, []);
  assert.deepEqual(ai.errors.map((e) => e.span), ["Should you"]);
  assert.match(ai.errors[0].explain_vi, /\(xem bản dịch chuẩn ở trên\)\.$/);
});

test("a short part is only dropped when it sits word for word in the reference", () => {
  const branch = { en: "The board is considering opening a new branch in Can Tho.", reference_vi: "Hội đồng quản trị đang cân nhắc mở chi nhánh mới ở Cần Thơ." };
  const raw = { errors: [
    { span: "opening", learner: "mở", tag: "vocab", explain_vi: "bắt bẻ" },
    { span: "is considering", learner: "được cân nhắc", tag: "voice", explain_vi: "đang cân nhắc" }
  ], verdict: "gan_dung", vocab: 7, grammar: 5, context: 7, tip_vi: "" };
  assert.deepEqual(parseGrade(JSON.stringify(raw), branch, []).errors.map((e) => e.span), ["is considering"]);
  const meet = { en: "We were not able to meet the deadline.", reference_vi: "Chúng tôi đã không kịp hạn chót." };
  const wrong = { errors: [{ span: "meet", learner: "gặp", tag: "polysemy", explain_vi: "meet = kịp" }], verdict: "sai", vocab: 4, grammar: 4, context: 2, tip_vi: "" };
  assert.equal(parseGrade(JSON.stringify(wrong), meet, []).errors.length, 1);
});

test("the prompt forbids double quotes inside explanations", () => {
  assert.match(buildPrompt(item, "x", []), /ngoặc kép/);
});

test("a wrong main meaning caps every score at 4", () => {
  const ai = parseGrade(JSON.stringify({ ...good, vocab: 8, grammar: 9, context: 7 }), item, []);
  assert.deepEqual([ai.vocab, ai.grammar, ai.context], [4, 4, 4]);
});

test("grading returns done on a valid reply", async () => {
  const result = await gradeTranslation(item, "Cái bảng đang cân nhắc chuyển trụ sở chính.", { ...opts, fetchImpl: reply(good) });
  assert.equal(result.status, "done");
  assert.equal(result.ai.context, 2);
  assert.equal(result.ai.verdict, "sai");
});

test("grading retries once when the reply is off-schema", async () => {
  let calls = 0;
  const fetchImpl = async () => { calls++; return { ok: true, json: async () => ({ response: calls === 1 ? "{}" : JSON.stringify(good) }) }; };
  const result = await gradeTranslation(item, "x", { ...opts, fetchImpl });
  assert.equal(calls, 2);
  assert.equal(result.status, "done");
});

test("grading stays pending after two bad replies", async () => {
  const result = await gradeTranslation(item, "x", { ...opts, fetchImpl: reply("{}") });
  assert.equal(result.status, "pending");
});

test("grading stays pending when ollama is unreachable", async () => {
  const fetchImpl = async () => { throw new Error("Failed to fetch"); };
  const result = await gradeTranslation(item, "x", { ...opts, fetchImpl });
  assert.equal(result.status, "pending");
  assert.match(result.reason, /Failed to fetch/);
  assert.equal(await warmUp({ ...opts, fetchImpl }), false);
});

test("prompt carries the sentence, the answer, the weaknesses and the unknown words", () => {
  const prompt = buildPrompt(proposal, "Proposal? Sẽ được xe lại committee?", ["proposal", "committee"]);
  assert.match(prompt, /The proposal will be reviewed/);
  assert.match(prompt, /xe lại committee/);
  assert.match(prompt, /chủ động\/bị động/);
  assert.match(prompt, /không biết/iu);
  assert.match(prompt, /proposal, committee/);
});

test("ollama readiness is a quick yes or no that never throws", async () => {
  assert.equal(await isOllamaReady({ url: "http://x", fetchImpl: async () => ({ ok: true }) }), true);
  assert.equal(await isOllamaReady({ url: "http://x", fetchImpl: async () => ({ ok: false }) }), false);
  assert.equal(await isOllamaReady({ url: "http://x", fetchImpl: async () => { throw new TypeError("Failed to fetch"); } }), false);
});

test("an unreachable AI is reported as offline so a batch can stop early", async () => {
  const result = await gradeTranslation({ en: "x", reference_vi: "y" }, "z", { url: "http://x", model: "m", fetchImpl: async () => { throw new TypeError("Failed to fetch"); } });
  assert.equal(result.status, "pending");
  assert.equal(result.offline, true);
});

const task = { id: "w-0001", part: "writing", kind: "sentence", prompt: "Write ONE sentence.", situation_vi: "Hai đồng nghiệp xem tài liệu.", words: ["review", "before"], sample_en: "They are reviewing the contract before the meeting.", minWords: 5 };
const email = { id: "w-0011", part: "writing", kind: "email", prompt: "Reply.", source: "Dear all", minWords: 50, sample_en: "Dear Karen" };
const wrote = "She review the contract before meeting.";
const writingReply = { checks: [true], errors: [{ span: "She review", fix: "She reviews", tag: "structure", explain_vi: "Thêm s." }, { span: "before meeting", fix: "before the meeting", tag: "article", explain_vi: "Cần the." }], verdict: "gan_dung", vocab: 8, grammar: 5, context: 9, tip_vi: "Đọc lại động từ." };

test("required words may change form but must be there", () => {
  assert.deepEqual(missingWords("They reviewed it before lunch.", ["review", "before"]), []);
  assert.deepEqual(missingWords("The printer is out of order, so we left.", ["out of order", "so"]), []);
  assert.deepEqual(missingWords("We bought some software.", ["so"]), ["so"]);
  assert.deepEqual(missingWords("Send it by Friday.", ["submit", "by"]), ["submit"]);
  assert.equal(countWords("I don't know, it's fine."), 5);
});

test("writing errors must quote what the learner wrote, and a fix equal to the text is dropped", () => {
  const ai = parseWritingGrade(JSON.stringify({ ...writingReply, errors: [...writingReply.errors, { span: "the board approved", fix: "x", tag: "vocab", explain_vi: "bịa" }, { span: "the contract", fix: "the contract", tag: "article", explain_vi: "không đổi" }] }), task, wrote, []);
  assert.deepEqual(ai.errors.map((e) => e.span), ["She review", "before meeting"]);
  assert.equal(ai.errors[1].tag, "article");
});

test("a missing required word becomes a task error and blocks a pass", () => {
  const ai = parseWritingGrade(JSON.stringify({ errors: [], verdict: "dung", vocab: 10, grammar: 10, context: 10, tip_vi: "" }), task, "They are reading the contract.", ["review", "before"]);
  assert.equal(ai.verdict, "gan_dung");
  assert.equal(ai.context, 4);
  assert.deepEqual(ai.errors.map((e) => [e.tag, e.fix]), [["task", "review"], ["task", "before"]]);
});

test("a too short e-mail cannot pass and its task score is capped", () => {
  const ai = parseWritingGrade(JSON.stringify({ errors: [], verdict: "dung", vocab: 9, grammar: 9, context: 9, tip_vi: "" }), email, "Dear Karen, thanks. How do I apply?", []);
  assert.equal(ai.verdict, "gan_dung");
  assert.equal(ai.context, 6);
});

test("the writing prompt carries the task, the required words, the word count and the sample", () => {
  const prompt = buildWritingPrompt({ ...email, kind: "email" }, "Dear Karen, thanks.", []);
  assert.match(prompt, /E-mail cần trả lời:\nDear all/);
  assert.match(prompt, /Số từ tối thiểu: 50\. Bài học viên có 3 từ/);
  assert.match(buildWritingPrompt(task, wrote), /Từ bắt buộc: review, before/);
  assert.match(buildWritingPrompt(task, wrote), /NGUYÊN VĂN từ bài của học viên/);
});

test("gradeAnswer sends writing to the writing grader with its own schema", async () => {
  let body;
  const fetchImpl = async (url, init) => { body = JSON.parse(init.body); return { ok: true, json: async () => ({ response: JSON.stringify(writingReply) }) }; };
  const result = await gradeAnswer(task, wrote, { ...opts, fetchImpl });
  assert.equal(result.status, "done");
  assert.ok(body.format.properties.errors.items.properties.fix);
  const offline = await gradeWriting(task, wrote, { ...opts, fetchImpl: async () => { throw new Error("Failed to fetch"); } });
  assert.equal(offline.offline, true);
});

test("the task checklist decides the verdict, not the model's mood", () => {
  const reply2 = (checks, verdict, context) => JSON.stringify({ checks, errors: [], verdict, vocab: 6, grammar: 4, context, tip_vi: "" });
  const mail = { ...email, checklist: ["Suggest two topics", "Explain why one topic is important"] };
  const long = "word ".repeat(60);
  const harsh = parseWritingGrade(reply2([true, true], "sai", 1), mail, long, []);
  assert.equal(harsh.verdict, "gan_dung");
  assert.ok(harsh.context >= 5);
  const half = parseWritingGrade(reply2([true, false], "dung", 9), mail, long, []);
  assert.equal(half.verdict, "gan_dung");
  assert.equal(half.context, 5);
  assert.deepEqual(half.errors.map((e) => [e.tag, e.fix]), [["task", "Explain why one topic is important"]]);
  assert.equal(parseWritingGrade(reply2([false, false], "gan_dung", 6), mail, long, []).verdict, "sai");
  assert.match(buildWritingPrompt(mail, "x"), /Yêu cầu của đề:\n1\. Suggest two topics\n2\. Explain why/);
});
