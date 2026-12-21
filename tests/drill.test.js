import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildDrill, findCloze, pickMode, checkTyped, missedCard, meaningChoices, DRILL_SIZE } from "../js/drill.js";

const vocab = JSON.parse(readFileSync(new URL("../content/vocab.json", import.meta.url), "utf8")).map((v) => ({ ...v, kind: "vocab" }));
const deck = Array.from({ length: 30 }, (_, i) => ({ id: `v-${i}`, kind: "vocab", word: `w${i}`, example: "x" }));
deck.push({ id: "g-1", kind: "grammar" });
const cards = Object.fromEntries(deck.slice(0, 20).map((e, i) => [e.id, { box: i < 3 ? 0 : 4, lapses: 0, due: "2099-01-01" }]));
cards["g-1"] = { box: 0, due: "2099-01-01" };
const rng = () => 0.5;

test("a round takes eight learned words, weakest first, never grammar or unseen cards", () => {
  const round = buildDrill(deck, cards, new Set(), rng);
  assert.equal(round.length, DRILL_SIZE);
  assert.ok(round.every((e) => e.kind === "vocab" && cards[e.id]));
  const weak = buildDrill(deck, { "v-0": { box: 0 }, "v-1": { box: 5 }, ...Object.fromEntries(deck.slice(2, 20).map((e) => [e.id, { box: 5 }])) }, new Set(), rng);
  assert.ok(weak.some((e) => e.id === "v-0"));
});

test("words already drilled this session come back only when nothing else is left", () => {
  const first = buildDrill(deck, cards, new Set(), rng);
  const seen = new Set(first.map((e) => e.id));
  const second = buildDrill(deck, cards, seen, rng);
  assert.ok(second.every((e) => !seen.has(e.id)));
  const third = buildDrill(deck, cards, new Set([...seen, ...second.map((e) => e.id)]), rng);
  assert.equal(third.length, DRILL_SIZE);
  assert.equal(third.filter((e) => !seen.has(e.id) && !second.includes(e)).length, 4);
});

test("the gap is found in at least 200 of the example sentences", () => {
  const found = vocab.filter(findCloze);
  assert.ok(found.length >= 200, `${found.length}/${vocab.length}`);
  assert.deepEqual(findCloze({ word: "invoice", example: "Please send the invoices today." }), { before: "Please send the ", answer: "invoices", after: " today." });
  assert.equal(findCloze({ word: "front desk", example: "Ask at the front desk." }).answer, "front desk");
  assert.equal(findCloze({ word: "party", example: "Both parties signed." }).answer, "parties");
  assert.equal(findCloze({ word: "résumé", example: "Attach your résumé, please." }).answer, "résumé");
  assert.equal(findCloze({ word: "meet", example: "We met the deadline." }), null);
});

test("a word with no gap or no voice falls back to typing", () => {
  const entry = { word: "meet", example: "We met the deadline." };
  for (const r of [0, 0.5, 0.99]) assert.equal(pickMode(entry, { canSpeak: false, rng: () => r }), "type");
  const modes = new Set([0, 0.4, 0.8].map((r) => pickMode({ word: "invoice", example: "Send the invoice." }, { canSpeak: true, rng: () => r })));
  assert.deepEqual([...modes].sort(), ["cloze", "listen", "type"]);
  assert.equal(pickMode({ word: "invoice", example: "Send the invoice." }, { canSpeak: true, prefer: "cloze" }), "cloze");
  assert.equal(pickMode(entry, { canSpeak: true, prefer: "cloze", rng: () => 0 }), "type");
});

test("typed answers: exact, one-letter typo, base form, wrong", () => {
  assert.deepEqual(checkTyped(" Invoice. ", "invoice"), { ok: true });
  assert.deepEqual(checkTyped("invoise", "invoice"), { ok: true, typo: true });
  assert.deepEqual(checkTyped("meet", "met", "meet"), { ok: true, wrongForm: true });
  assert.deepEqual(checkTyped("bil", "bill"), { ok: false });
  assert.deepEqual(checkTyped("receipt", "invoice"), { ok: false });
  assert.deepEqual(checkTyped("", "invoice"), { ok: false });
  assert.deepEqual(checkTyped("resume", "résumé"), { ok: true });
});

test("a miss brings the card back tomorrow one box lower, never below zero", () => {
  assert.deepEqual(missedCard({ box: 3, due: "2027-02-01", lapses: 1 }, "2027-01-10"), { box: 2, due: "2027-01-11", lapses: 1 });
  assert.equal(missedCard({ box: 0, due: "2027-02-01" }, "2027-01-10").box, 0);
});

test("listening choices always have four meanings, with the everyday trap for polysemy words", () => {
  const meet = vocab.find((v) => v.id === "v-meet");
  const plain = vocab.find((v) => !v.common_vi);
  for (const entry of [meet, plain]) {
    const choices = meaningChoices(entry, vocab);
    assert.equal(choices.length, 4);
    assert.equal(new Set(choices.map((c) => c.text)).size, 4);
    assert.equal(choices.filter((c) => c.kind === "right").length, 1);
  }
  assert.ok(meaningChoices(meet, vocab).some((c) => c.kind === "trap"));
});
