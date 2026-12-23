import { readFileSync } from "node:fs";
import { LISTENING, LISTENING_END, SOUND_CHECK, STUDIO, UNITS, examItems, examScript } from "../js/exam.js";
import { clipKey } from "../js/speech.js";

const papers = UNITS.map(({ id }) => JSON.parse(readFileSync(new URL(`../content/exams/${id}.json`, import.meta.url), "utf8")));
const linesOf = (...units) => examItems(...units).filter((x) => LISTENING.includes(x.part)).flatMap(examScript);
const own = papers.map((paper) => new Set(["part1", "part2", "part3", "part4"].flatMap((part) => paper[part]).flatMap((item) => [item.question, ...(item.choices || []).map((c, i) => `${"ABCD"[i]}. ${c}`), ...(item.lines || []).map((l) => l.text), ...(item.questions || []).map((q) => q.prompt)])));
const packs = {};

for (const [gender, voices] of Object.entries(STUDIO)) {
  for (const voice of Object.keys(voices)) {
    const second = Object.keys(voices).find((v) => v !== voice);
    const put = (name, lines) => {
      packs[`${voice}/${name}`] = Object.fromEntries(lines.filter((l) => l.speaker[0] === gender).map((l) => [clipKey(l), { voice: l.speaker === gender ? voice : second, text: l.text }]));
    };
    papers.forEach((paper, u) => put(UNITS[u].id, linesOf(paper).filter((l) => own[u].has(l.text))));
    const shared = papers.flatMap((a, u) => papers.slice(u).flatMap((b) => linesOf(...new Set([a, b])).filter((l) => !own[u].has(l.text) && !own[papers.indexOf(b)].has(l.text))));
    put("say", [...SOUND_CHECK, ...LISTENING_END, ...shared]);
  }
}
process.stdout.write(JSON.stringify(packs));
