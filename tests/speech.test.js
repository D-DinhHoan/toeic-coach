import { test } from "node:test";
import assert from "node:assert/strict";
import { englishVoices, castVoices, scriptFor, voiceGender } from "../js/speech.js";

const voice = (name, lang, localService = true) => ({ name, lang, localService });
const zira = voice("Microsoft Zira - English (United States)", "en-US");
const david = voice("Microsoft David - English (United States)", "en-US");
const hazel = voice("Microsoft Hazel - English (United Kingdom)", "en-GB");
const remote = voice("Google UK English Male", "en-GB", false);
const french = voice("Microsoft Julie", "fr-FR");

test("only English voices, offline ones first", () => {
  const list = englishVoices([remote, french, hazel, zira]);
  assert.deepEqual(list.map((v) => v.name), [hazel.name, zira.name, remote.name]);
});

test("voice gender is guessed from the name", () => {
  assert.equal(voiceGender(zira), "W");
  assert.equal(voiceGender(david), "M");
  assert.equal(voiceGender(remote), "M");
  assert.equal(voiceGender(voice("English United States", "en-US")), null);
});

test("on a laptop each speaker gets a real voice of the right gender", () => {
  const cast = castVoices(["M", "W", "M2"], [zira, david, hazel], {});
  assert.equal(cast.W.voice, hazel);
  assert.equal(cast.M.voice, david);
  assert.equal(cast.M.pitch, 1);
  assert.equal(cast.M2.voice, david);
  assert.ok(cast.M2.pitch < 1);
});

test("on Android, where voices are only regions, the man is pitched down", () => {
  const us = voice("English United States", "en-US");
  const uk = voice("English United Kingdom", "en-GB");
  const cast = castVoices(["W", "M"], [us, uk], {});
  assert.equal(cast.W.pitch, 1);
  assert.notEqual(cast.M.voice, cast.W.voice);
  assert.ok(cast.M.pitch < 1);
});

test("a voice the learner picked for men is trusted as is", () => {
  const us = voice("English United States", "en-US");
  const uk = voice("English United Kingdom", "en-GB");
  const cast = castVoices(["W", "M"], [us, uk], { M: uk.name });
  assert.equal(cast.M.voice, uk);
  assert.equal(cast.M.pitch, 1);
});

test("with the British pack installed every laptop role is British first", () => {
  const george = voice("Microsoft George - English (United Kingdom)", "en-GB");
  const susan = voice("Microsoft Susan - English (United Kingdom)", "en-GB");
  const cast = castVoices(["W", "M", "W2", "M2"], [david, zira, susan, hazel, george], {});
  assert.deepEqual([cast.W.voice, cast.M.voice, cast.W2.voice, cast.M2.voice], [hazel, george, susan, david]);
  assert.ok(Object.values(cast).every((role) => role.pitch === 1));
});

test("with a single voice every speaker still sounds different", () => {
  const cast = castVoices(["W", "M"], [zira], {});
  assert.equal(cast.W.voice, zira);
  assert.equal(cast.M.voice, zira);
  assert.ok(cast.M.pitch < 1);
});

test("with no voices the browser default is used", () => {
  assert.equal(castVoices(["W"], [], {}).W.voice, null);
});

test("Part 2 reads the question, then A, B, C in the other voice", () => {
  const lines = scriptFor({ part: "part2", speakers: ["W", "M"], question: "Where is it?", choices: ["Here.", "Yes.", "At ten."] });
  assert.deepEqual(lines.map((l) => [l.speaker, l.text]), [["W", "Where is it?"], ["M", "A. Here."], ["M", "B. Yes."], ["M", "C. At ten."]]);
});

test("Part 3 and 4 read the lines in order", () => {
  const lines = scriptFor({ part: "part3", lines: [{ speaker: "M", text: "Hi." }, { speaker: "W", text: "Hello." }] });
  assert.deepEqual(lines.map((l) => l.speaker), ["M", "W"]);
});
