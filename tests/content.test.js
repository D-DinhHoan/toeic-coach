import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkVocab, checkGrammar, toDeck } from "../js/content.js";

const load = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const vocab = load("content/vocab.json");
const grammar = load("content/grammar.json");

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
