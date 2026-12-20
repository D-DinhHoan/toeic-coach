import { test } from "node:test";
import assert from "node:assert/strict";
import { parseGrade, gradeTranslation, buildPrompt, warmUp, isOllamaReady } from "../js/grader.js";

const item = { en: "The board is considering moving the headquarters.", reference_vi: "Hội đồng quản trị đang cân nhắc chuyển trụ sở chính." };
const good = { vocab: 4, grammar: 3, context: 2, reference_vi: "Hội đồng quản trị…", errors: [{ span: "board", tag: "polysemy", explain_vi: "hội đồng quản trị" }], praise_vi: "Khá lắm" };
const opts = { url: "http://ollama", model: "m" };
const reply = (body) => async () => ({ ok: true, json: async () => ({ response: typeof body === "string" ? body : JSON.stringify(body) }) });

test("parseGrade accepts a valid result and clamps scores", () => {
  const ai = parseGrade(JSON.stringify({ ...good, vocab: 14, grammar: -2 }));
  assert.equal(ai.vocab, 10);
  assert.equal(ai.grammar, 0);
  assert.equal(ai.errors[0].tag, "polysemy");
});

test("parseGrade rejects broken json and missing fields", () => {
  assert.equal(parseGrade("not json"), null);
  assert.equal(parseGrade(JSON.stringify({ vocab: 1 })), null);
  assert.equal(parseGrade(JSON.stringify({ ...good, errors: "x" })), null);
});

test("unknown tags fall back to structure, malformed errors dropped", () => {
  const ai = parseGrade(JSON.stringify({ ...good, errors: [{ span: "a", tag: "weird", explain_vi: "b" }, { span: 3 }] }));
  assert.deepEqual(ai.errors, [{ span: "a", tag: "structure", explain_vi: "b" }]);
});

test("grading returns done on a valid reply", async () => {
  const result = await gradeTranslation(item, "Cái bảng…", { ...opts, fetchImpl: reply(good) });
  assert.equal(result.status, "done");
  assert.equal(result.ai.context, 2);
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

test("prompt carries the sentence, the answer and the learner weaknesses", () => {
  const prompt = buildPrompt(item, "Cái bảng");
  assert.match(prompt, /The board is considering/);
  assert.match(prompt, /Cái bảng/);
  assert.match(prompt, /chủ động\/bị động/);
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
