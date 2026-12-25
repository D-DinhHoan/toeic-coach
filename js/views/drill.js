import { weightForBox, widthForWord } from "../mastery.js";
import { buildDrill, findCloze, pickMode, checkTyped, missedCard, meaningChoices, MODES } from "../drill.js";
import { shuffle } from "../review.js";
import { castVoices, play } from "../speech.js";
import { loadLocal } from "../state.js";
import { escapeHtml, arrow } from "./reading.js";
import { nextQuestion } from "../motion.js";

const synth = globalThis.speechSynthesis;
const MODE_VI = { listen: "Nghe → chọn nghĩa", type: "Nghĩa → gõ từ", cloze: "Câu khuyết từ" };
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const hintFor = (word) => word.split(" ").map((w) => `${w[0]}${" _".repeat(w.length - 1)}`).join("   ");

export function mountDrill(root, { deck, cards, today, onSave, onAnswer }) {
  const seen = new Set();
  let round = [];
  let results = [];
  let index = 0;
  let task = null;
  let stop = null;

  function startRound() {
    const picked = buildDrill(deck, cards, seen);
    const plan = shuffle(picked.map((_, i) => MODES[i % MODES.length]));
    round = picked.map((entry, i) => {
      const cloze = findCloze(entry);
      const mode = pickMode(entry, { canSpeak: Boolean(synth), prefer: plan[i] });
      return { entry, mode, cloze, choices: mode === "listen" ? meaningChoices(entry, deck) : null };
    });
    round.forEach((t) => seen.add(t.entry.id));
    results = [];
    index = 0;
  }

  function speak() {
    stop?.();
    if (!synth || !task || task.mode === "type") return;
    const settings = loadLocal("settings");
    const lines = task.mode === "listen"
      ? [{ speaker: "W", text: task.entry.word, pause: 700 }, { speaker: "W", text: task.entry.example, pause: 0 }]
      : [{ speaker: "W", text: task.entry.example, pause: 0 }];
    stop = play(lines, castVoices(["W"], synth.getVoices(), { W: settings.voiceW, M: settings.voiceM }), settings.rate || 1);
  }

  const answered = () => results.length > index;

  function wordTitle(entry) {
    const box = cards[entry.id]?.box ?? null;
    return `<h1 id="drill-word" class="word" lang="en" style="--w:${weightForBox(box)};--len:${entry.word.length};--wd:${widthForWord(entry.word)}">${escapeHtml(entry.word)}</h1>`;
  }

  function stageView() {
    const { entry, mode, cloze } = task;
    const done = answered();
    const listenButton = `<button type="button" class="secondary drill-play" data-action="play">${icon("play")}${mode === "listen" ? "Nghe từ" : "Nghe câu"} <span class="key">P</span></button>`;
    let body;
    if (mode === "listen") {
      body = done
        ? `${wordTitle(entry)}<p class="review-example" lang="en">${escapeHtml(entry.example)}</p>`
        : `<h1 class="sr-only">Nghe rồi chọn nghĩa</h1><p class="drill-blank" aria-hidden="true"><span class="gap"></span></p><p class="listen-hint">Chữ bị ẩn. Nghe từ và câu ví dụ, rồi chọn nghĩa. Chọn xong mới hiện chữ.</p>`;
      body += listenButton;
    } else if (mode === "type") {
      body = `
        ${done ? wordTitle(entry) : `<h1 class="drill-meaning">${escapeHtml(entry.office_vi)}</h1>`}
        <p class="translation">${escapeHtml(entry.example_vi)}</p>`;
    } else {
      const result = results[index];
      const gap = !done ? `<span class="gap" aria-label="chỗ trống"></span>`
        : `<span class="gap is-filled">${result.ok ? "" : `<s>${escapeHtml(result.typed)}</s> `}<b>${escapeHtml(cloze.answer)}</b></span>`;
      body = `
        <h1 class="sr-only">Điền từ còn thiếu</h1>
        <p class="sentence" lang="en">${escapeHtml(cloze.before)}${gap}${escapeHtml(cloze.after)}</p>
        <p class="translation">${escapeHtml(entry.example_vi)}</p>
        ${listenButton}`;
    }
    const box = cards[entry.id]?.box ?? 0;
    return `
      <section class="review-stage drill-stage">
        ${body}
        <p class="readout mono">${MODE_VI[mode]} · ${escapeHtml(entry.pos)} · hộp ${box}/5</p>
      </section>`;
  }

  function resultView() {
    const { entry, mode, cloze } = task;
    const r = results[index];
    const note = r.ok
      ? r.typo ? `Đúng rồi, nhưng viết là <b lang="en">${escapeHtml(mode === "cloze" ? cloze.answer : entry.word)}</b> nha.`
        : r.wrongForm ? `Đúng từ rồi. Trong câu này dạng đúng là <b lang="en">${escapeHtml(cloze.answer)}</b>.`
          : "Chuẩn rồi!"
      : `${mode === "listen" ? "Chưa đúng." : `Bạn gõ <s lang="en">${escapeHtml(r.typed || "…")}</s>.`} Từ này quay lại vào ngày mai.`;
    const common = entry.common_vi ? ` Không phải <s>${escapeHtml(entry.common_vi)}</s>.` : "";
    return `
      <p class="feedback" role="status">${note}</p>
      <p class="back-meaning"><span lang="en">${escapeHtml(entry.word)}</span>: ${escapeHtml(entry.office_vi)}.${common}</p>
      ${mode === "listen" ? `<p class="back-translation">${escapeHtml(entry.example_vi)}</p>` : `<p class="back-example" lang="en">${escapeHtml(entry.example)}</p>`}
      <button type="button" class="primary" data-action="next">${index === round.length - 1 ? "Xem kết quả" : "Thẻ tiếp"} <span class="mono key-hint">Enter</span>${arrow}</button>`;
  }

  function answerView() {
    if (answered()) return resultView();
    if (task.mode === "listen") {
      return `
        <h2 class="answer-title">Từ vừa nghe nghĩa là gì?</h2>
        <ol class="choices" aria-label="Chọn nghĩa">
          ${task.choices.map((c, i) => `<li><button type="button" data-action="pick" data-index="${i}"><span class="mono">${i + 1}</span><span class="choice-text">${escapeHtml(c.text)}</span></button></li>`).join("")}
        </ol>
        <p class="answer-hint key-hint mono">Phím 1–4 để chọn · P để nghe lại</p>`;
    }
    const target = task.mode === "cloze" ? task.cloze.answer : task.entry.word;
    return `
      <label class="field-label mono" for="drill-input">${task.mode === "cloze" ? "Chữ còn thiếu" : "Từ tiếng Anh"}</label>
      <p class="drill-hint mono" aria-label="Gợi ý: bắt đầu bằng ${escapeHtml(target[0])}, ${target.length} ký tự">${escapeHtml(hintFor(target))}</p>
      <input id="drill-input" class="drill-input" type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
      <button type="button" class="primary" data-action="check">Kiểm tra <span class="mono key-hint">Enter</span>${arrow}</button>`;
  }

  function summaryView() {
    const right = results.filter((r) => r.ok).length;
    const score = `${right}/${results.length}`;
    const missed = round.filter((_, i) => !results[i]?.ok);
    return `
      <section class="soon review-done quiz-done" aria-labelledby="done-title">
        <h1 id="done-title" class="word" style="--w:${weightForBox(Math.floor((right / results.length) * 5))};--len:${score.length};--wd:110">${score}</h1>
        <p>${missed.length ? `Sai ${missed.length} từ. Những từ này quay lại ở lượt ôn ngày mai.` : "Không sai từ nào. Đúng thì lịch ôn giữ nguyên, để từ còn kịp quay lại theo lịch."}</p>
        ${missed.length ? `<ul>${missed.map((t) => `<li><span lang="en">${escapeHtml(t.entry.word)}</span><span class="mono">${escapeHtml(t.entry.office_vi)} · ôn lại ngày mai</span></li>`).join("")}</ul>` : ""}
        <button type="button" class="primary" data-action="again">Ôn lẻ thêm 8 thẻ${arrow}</button>
        <a class="mono link" href="#/quick">Về Học nhanh</a>
      </section>`;
  }

  function draw() {
    if (!round.length) {
      root.innerHTML = `<section class="soon review-done"><h1 class="word" style="--w:150;--len:7;--wd:110">Ôn lẻ</h1><p>Học vài từ ở Ôn thẻ trước nha, Ôn lẻ chỉ dùng những từ bạn đã học.</p><a class="primary" href="#/review">Sang Ôn thẻ${arrow}</a></section>`;
      return;
    }
    if (index >= round.length) {
      root.innerHTML = summaryView();
      return;
    }
    task = round[index];
    root.innerHTML = `
      <div class="review drill">
        <div class="review-progress">
          <span class="mono">Ôn lẻ ${index + 1}/${round.length}</span>
          <div class="track" style="--p:${index / round.length}"><span class="fill"></span></div>
          <a class="mono link" href="#/quick">Dừng</a>
        </div>
        ${stageView()}
        <section class="review-answer" aria-live="polite">${answerView()}</section>
      </div>`;
  }

  function record(ok, extra = {}) {
    results[index] = { ok, ...extra };
    if (!ok) onSave(task.entry.id, missedCard(cards[task.entry.id], today));
    onAnswer?.(ok);
    draw();
    root.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
  }

  function enterTask() {
    draw();
    window.scrollTo(0, 0);
    root.querySelector("#drill-input, .choices button")?.focus({ preventScroll: true });
    if (navigator.userActivation?.hasBeenActive !== false) speak();
  }

  function act(action, target) {
    if (action === "play") speak();
    if (action === "pick" && task && !answered()) {
      const choice = task.choices[Number(target.dataset.index)];
      if (choice) record(choice.kind === "right");
    }
    if (action === "check" && task && !answered()) {
      const input = root.querySelector("#drill-input");
      if (!input?.value.trim()) return input?.focus();
      const verdict = task.mode === "cloze" ? checkTyped(input.value, task.cloze.answer, task.entry.word) : checkTyped(input.value, task.entry.word);
      record(verdict.ok, { ...verdict, typed: input.value.trim() });
    }
    if (action === "next" && answered()) {
      index += 1;
      stop?.();
      enterTask();
      nextQuestion(root);
    }
    if (action === "again") {
      startRound();
      enterTask();
      nextQuestion(root);
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && root.contains(target)) act(target.dataset.action, target);
  };
  const onKey = (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey || !task || index >= round.length) return;
    const inInput = event.target.id === "drill-input";
    if (event.key === "Enter" && (answered() || inInput)) act(answered() ? "next" : "check");
    else if (!inInput && event.key.toUpperCase() === "P") act("play");
    else if (!inInput && task.mode === "listen" && /^[1-4]$/.test(event.key)) act("pick", { dataset: { index: Number(event.key) - 1 } });
    else return;
    event.preventDefault();
  };

  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  startRound();
  enterTask();
  return () => {
    stop?.();
    root.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
  };
}
