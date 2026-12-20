import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkVocab, checkGrammar, checkQuestions, checkPassages, checkTranslations, checkListening, checkWriting, toDeck } from "../js/content.js";

const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const vocab = load("content/vocab.json");
const grammar = load("content/grammar.json");
const part5 = load("content/part5.json");
const part6 = load("content/part6.json");
const part7 = load("content/part7.json");
const translate = load("content/translate.json");
const listening = load("content/listening.json");
const writing = load("content/writing.json");

const PLACEMENT_MISSES = ["invoice", "front desk", "unload", "board", "headquarters", "suspend", "customs", "shipment", "brand", "proposal", "committee", "contractor", "bid", "faulty", "equipment", "merger", "workshop", "deadline", "audit", "sponsorship", "terms", "extend", "fluctuation", "exchange rate", "management", "postpone", "facility", "qualifications", "outline", "shareholder", "decline", "quarterly", "around the clock", "renovation", "disruption", "operations", "flaw", "recall", "thorough", "firm", "fraudulent", "meet", "cover", "launch", "promote"];

test("vocab entries are well formed", () => {
  assert.deepEqual(checkVocab(vocab), []);
});

test("grammar entries are well formed", () => {
  assert.deepEqual(checkGrammar(grammar), []);
});

test("content meets the V1 minimums", () => {
  assert.ok(vocab.length >= 200, `vocab ${vocab.length}`);
  assert.ok(vocab.filter((v) => v.common_vi).length >= 40, "polysemy cards");
  assert.ok(grammar.length >= 20, `grammar ${grammar.length}`);
});

test("every word missed in the placement test has a card", () => {
  const words = new Set(vocab.map((v) => v.word));
  assert.deepEqual(PLACEMENT_MISSES.filter((w) => !words.has(w)), []);
});

test("grammar covers the four weak spots", () => {
  const tags = new Set(grammar.flatMap((g) => g.tags));
  for (const tag of ["voice", "disguised-opener", "causative", "conditional"]) assert.ok(tags.has(tag), tag);
});

test("checker catches duplicates and missing fields", () => {
  const bad = [{ id: "v-a", word: "a", pos: "noun", office_vi: "x", example: "e", example_vi: "f", tags: [] }, { id: "v-a", word: "", tags: ["nope"] }];
  const problems = checkVocab(bad);
  assert.ok(problems.some((p) => p.includes("trùng id")));
  assert.ok(problems.some((p) => p.includes("thiếu word")));
  assert.ok(problems.some((p) => p.includes("tags lạ")));
});

test("deck keeps every card once and mixes one pattern into every ten", () => {
  const deck = toDeck(vocab, grammar);
  assert.equal(new Set(deck.map((e) => e.id)).size, vocab.length + grammar.length);
  assert.equal(deck.slice(0, 10).filter((e) => e.kind === "grammar").length, 1);
});

test("part 5 has 100+ well formed questions covering the weak spots", () => {
  assert.deepEqual(checkQuestions(part5, "part5"), []);
  assert.ok(part5.length >= 100, `part5 ${part5.length}`);
  const tags = new Set(part5.flatMap((q) => q.tags));
  for (const tag of ["voice", "disguised-opener", "causative", "conditional", "polysemy", "vocab"]) assert.ok(tags.has(tag), tag);
});

test("question checker catches bad answers, blanks and duplicate choices", () => {
  const bad = [{ id: "p5-x", part: "part5", level: "B1", tags: ["voice"], prompt: "No blank here.", choices: ["a", "a", "b", "c"], answer: 4, explain_vi: "x" }];
  const problems = checkQuestions(bad, "part5");
  assert.ok(problems.some((p) => p.includes("answer")));
  assert.ok(problems.some((p) => p.includes("___")));
  assert.ok(problems.some((p) => p.includes("choices")));
  assert.ok(problems.some((p) => p.includes("thiếu translation_vi")));
});

test("part 6 has 8+ passages with four blanks each", () => {
  assert.deepEqual(checkPassages(part6, "part6"), []);
  assert.ok(part6.length >= 8, `part6 ${part6.length}`);
  assert.ok(part6.every((p) => p.questions.some((q) => q.tags.includes("insert"))), "each passage has a sentence-insertion blank");
});

test("part 7 has 12+ sets with single and double passages", () => {
  assert.deepEqual(checkPassages(part7, "part7"), []);
  assert.ok(part7.length >= 12, `part7 ${part7.length}`);
  assert.ok(part7.some((p) => p.docs.length === 1) && part7.some((p) => p.docs.length === 2));
});

test("passage checker catches missing blanks, prompts and translations", () => {
  const bad = [{ id: "p6-x", part: "part6", level: "B1", docs: [{ label: "E-mail", text: "Only [1] and [2]." }], translation_vi: [],
    questions: [{ id: "p6-x-1", choices: ["a", "b", "c", "d"], answer: 0, tags: ["vocab"], explain_vi: "x", translation_vi: "y" }] }];
  const problems = checkPassages(bad, "part6");
  assert.ok(problems.some((p) => p.includes("4 câu")));
  assert.ok(problems.some((p) => p.includes("translation_vi")));
  const noPrompt = [{ ...bad[0], id: "p7-x", part: "part7", translation_vi: ["t"], questions: [{ ...bad[0].questions[0], id: "p7-x-1" }, { ...bad[0].questions[0], id: "p7-x-2", prompt: "Why?" }] }];
  assert.ok(checkPassages(noPrompt, "part7").some((p) => p.includes("prompt")));
});

test("translation bank has 80+ sentences from B1 to B2+ covering the weak spots", () => {
  assert.deepEqual(checkTranslations(translate), []);
  assert.ok(translate.length >= 80, `translate ${translate.length}`);
  for (const level of ["B1", "B2", "B2+"]) assert.ok(translate.some((t) => t.level === level), level);
  const tags = new Set(translate.flatMap((t) => t.tags));
  for (const tag of ["voice", "disguised-opener", "causative", "conditional", "polysemy"]) assert.ok(tags.has(tag), tag);
});

test("translation checker catches missing reference and bad level", () => {
  const problems = checkTranslations([{ id: "t-1", level: "C2", en: "Hi.", reference_vi: "", note_vi: "x", tags: ["vocab"] }]);
  assert.ok(problems.some((p) => p.includes("reference_vi")));
  assert.ok(problems.some((p) => p.includes("level")));
});

test("listening has 40 Part 2, 10 Part 3 and 8 Part 4 items, well formed", () => {
  assert.deepEqual(checkListening(listening), []);
  assert.equal(listening.part2.length, 40);
  assert.equal(listening.part3.length, 10);
  assert.equal(listening.part4.length, 8);
  assert.ok(listening.part3.filter((t) => t.speakers.length === 3).length >= 2, "some Part 3 talks have 3 voices");
});

test("listening checker catches a missing translation and a wrong speaker count", () => {
  const bad = structuredClone(listening);
  bad.part2[0].choices_vi = ["a", "b"];
  bad.part4[0].lines.push({ speaker: "M", text: "Hi.", vi: "Chào." });
  const problems = checkListening(bad);
  assert.ok(problems.some((p) => p.startsWith("part2[0]")));
  assert.ok(problems.some((p) => p.startsWith("part4[0]")));
});

test("writing has 10 sentence, 4 e-mail and 4 opinion tasks whose samples meet them", () => {
  assert.deepEqual(checkWriting(writing), []);
});

test("writing checker catches a sample that skips a required word", () => {
  const bad = structuredClone(writing);
  bad[0].sample_en = "They are reading.";
  assert.ok(checkWriting(bad).some((p) => p.startsWith("writing[0]") && p.includes("đủ từ")));
});
