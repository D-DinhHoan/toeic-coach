import { weightForBox, widthForWord } from "../mastery.js";
import { buildSession, nextReview } from "../srs.js";
import { buildChoices, needsChoice, summarize } from "../review.js";
import { nextQuestion } from "../motion.js";

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const arrow = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;
const SETTLE_MS = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 700;

function backBlock(entry, showMeaning = true) {
  if (entry.kind === "grammar") {
    return `
      <p class="back-meaning">${escapeHtml(entry.meaning_vi)}</p>
      <p class="back-example" lang="en">${escapeHtml(entry.example)}</p>
      <p class="back-translation">${escapeHtml(entry.example_vi)}</p>
      <p class="back-trap"><span class="mono">Bẫy</span> ${escapeHtml(entry.trap_vi)}</p>`;
  }
  const common = entry.common_vi ? ` Không phải <s>${escapeHtml(entry.common_vi)}</s>.` : "";
  return `
    ${showMeaning ? `<p class="back-meaning">${escapeHtml(entry.office_vi)}.${common}</p>` : ""}
    <p class="back-translation">${escapeHtml(entry.example_vi)}</p>`;
}

function choiceList(choices, picked) {
  return `
    <ol class="choices" aria-label="Chọn nghĩa công sở">
      ${choices.map((choice, index) => {
        const state = picked == null ? "" : choice.kind === "right" ? "is-right" : index === picked ? "is-wrong" : "is-dim";
        const note = picked != null && choice.kind === "trap" ? `<span class="mono">Nghĩa đời thường</span>` : "";
        return `<li><button type="button" class="${state}" data-action="pick" data-index="${index}" ${picked != null ? "disabled" : ""}>
          <span class="mono">${index + 1}</span><span class="choice-text">${escapeHtml(choice.text)}</span>${note}</button></li>`;
      }).join("")}
    </ol>`;
}

function feedback(choice) {
  if (choice.kind === "right") return "Chuẩn rồi! Nét chữ đậm thêm một bậc.";
  if (choice.kind === "trap") return "Dính bẫy nghĩa đời thường rồi nha. Thẻ này quay lại vào ngày mai.";
  return "Chưa đúng. Thẻ này quay lại vào ngày mai.";
}

export function mountReview(root, { deck, cards, today, config, startId, onSave }) {
  let queue = buildSession(deck, cards, today, config.NEW_PER_DAY);
  const started = deck.find((entry) => entry.id === startId);
  if (started) queue = [started, ...queue.filter((entry) => entry !== started)];
  let index = 0;
  let phase = "front";
  let choices = null;
  let picked = null;
  let busy = false;
  const results = [];

  function cardView(entry) {
    const card = cards[entry.id];
    const box = card?.box ?? null;
    const weight = weightForBox(box);
    if (needsChoice(entry) && !choices) choices = buildChoices(entry, deck);
    let answer;
    if (needsChoice(entry)) {
      answer = `
        <h2 class="answer-title">Nghĩa công sở là gì?</h2>
        ${choiceList(choices, picked)}
        ${picked == null ? `<p class="answer-hint key-hint mono">Phím 1–4 để chọn</p>` : ""}
        ${picked != null ? `<p class="feedback" role="status">${feedback(choices[picked])}</p>${backBlock(entry, false)}
          <button type="button" class="primary" data-action="next">Thẻ tiếp <span class="mono key-hint">Enter</span>${arrow}</button>` : ""}`;
    } else if (phase === "front") {
      answer = `
        <p class="answer-hint">Tự nhớ nghĩa công sở trong đầu, rồi lật thẻ kiểm tra.</p>
        <button type="button" class="secondary wide" data-action="flip">Lật thẻ <span class="key">Space</span></button>`;
    } else {
      answer = `
        ${backBlock(entry)}
        <div class="rate">
          <button type="button" class="secondary" data-action="rate" data-correct="0">Quên <span class="key">1</span></button>
          <button type="button" class="primary" data-action="rate" data-correct="1">Nhớ <span class="key">2</span></button>
        </div>`;
    }
    return `
      <div class="review">
        <div class="review-progress">
          <span class="mono">Thẻ ${index + 1}/${queue.length}</span>
          <div class="track" style="--p:${index / queue.length}"><span class="fill"></span></div>
          <a class="mono link" href="#/quick">Dừng</a>
        </div>
        <section class="review-stage" aria-labelledby="review-word">
          <h1 id="review-word" class="word" lang="en" style="--w:${weight};--len:${entry.front.length};--wd:${widthForWord(entry.front)}">${escapeHtml(entry.front)}</h1>
          <p class="readout mono">${escapeHtml(entry.id)} · ${entry.kind === "grammar" ? "Cấu trúc" : escapeHtml(entry.pos)} · ${box == null ? "Mới" : `Hộp ${box}/5`} · wght <b id="review-wght">${weight}</b></p>
          <p class="review-example" lang="en">${escapeHtml(entry.example)}</p>
        </section>
        <section class="review-answer" aria-live="polite">${answer}</section>
      </div>`;
  }

  function summaryView() {
    const sum = summarize(results, cards, today);
    return `
      <section class="soon review-done" aria-labelledby="done-title">
        <h1 id="done-title" class="word" style="--w:900;--len:4;--wd:110">Xong</h1>
        <p>Bạn vừa ôn ${sum.total} thẻ: nhớ ${sum.remembered}, quên ${sum.forgotten}. Thẻ quên sẽ quay lại vào ngày mai.</p>
        <ul>
          <li><span>Nhớ</span><span class="mono">${sum.remembered} thẻ · đậm thêm một bậc</span></li>
          <li><span>Quên</span><span class="mono">${sum.forgotten} thẻ · về hộp 0</span></li>
          <li><span>Đến hạn ngày mai</span><span class="mono">${sum.tomorrow} thẻ</span></li>
        </ul>
        <a class="primary" href="#/review/drill">Ôn lẻ · 2 phút <span class="mono">Nghe, gõ từ</span>${arrow}</a>
        <a class="mono link" href="#/quick">Về Học nhanh</a>
      </section>`;
  }

  function emptyView() {
    const next = Object.values(cards).map((card) => card.due).filter((due) => due > today).sort()[0];
    return `
      <section class="soon review-done" aria-labelledby="done-title">
        <h1 id="done-title" class="word" style="--w:900;--len:6;--wd:110">Hết thẻ</h1>
        <p>Hôm nay không còn thẻ nào đến hạn.${next ? ` Lượt ôn tiếp theo vào ngày ${next.split("-").reverse().join("/")}.` : ""} Muốn nhớ chắc hơn thì làm một lượt Ôn lẻ: nghe từ, gõ từ, điền vào câu.</p>
        <a class="primary" href="#/review/drill">Ôn lẻ · 2 phút <span class="mono">Nghe, gõ từ</span>${arrow}</a>
        <a class="mono link" href="#/quick">Về Học nhanh</a>
      </section>`;
  }

  function draw() {
    root.innerHTML = !queue.length ? emptyView() : index >= queue.length ? summaryView() : cardView(queue[index]);
  }

  function grade(correct) {
    const entry = queue[index];
    const card = nextReview(cards[entry.id], correct, today);
    cards[entry.id] = card;
    onSave(entry.id, card);
    results.push({ id: entry.id, correct });
    const word = root.querySelector("#review-word");
    word?.style.setProperty("--w", weightForBox(card.box));
    const readout = root.querySelector("#review-wght");
    if (readout) readout.textContent = weightForBox(card.box);
  }

  function advance() {
    index += 1;
    phase = "front";
    choices = null;
    picked = null;
    busy = false;
    draw();
    nextQuestion(root);
    root.querySelector("button, .primary")?.focus({ preventScroll: true });
  }

  function act(action, target) {
    if (busy || index >= queue.length) return;
    const entry = queue[index];
    if (action === "flip" && phase === "front" && !needsChoice(entry)) {
      phase = "back";
      draw();
      const remember = root.querySelector('[data-correct="1"]');
      remember?.focus({ preventScroll: true });
      remember?.scrollIntoView({ block: "end", behavior: SETTLE_MS ? "smooth" : "auto" });
    }
    if (action === "pick" && needsChoice(entry) && picked == null) {
      const chosen = Number(target.dataset.index);
      if (!(chosen >= 0 && chosen < choices.length)) return;
      const before = weightForBox(cards[entry.id]?.box ?? null);
      grade(choices[chosen].kind === "right");
      picked = chosen;
      draw();
      const word = root.querySelector("#review-word");
      word.style.setProperty("--w", before);
      requestAnimationFrame(() => requestAnimationFrame(() => word.style.setProperty("--w", weightForBox(cards[entry.id].box))));
      const next = root.querySelector('[data-action="next"]');
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "end", behavior: SETTLE_MS ? "smooth" : "auto" });
    }
    if (action === "next" && picked != null) advance();
    if (action === "rate" && phase === "back") {
      busy = true;
      grade(target.dataset.correct === "1");
      setTimeout(advance, SETTLE_MS);
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && root.contains(target)) act(target.dataset.action, target);
  };
  const onKey = (event) => {
    if (event.target.closest?.("input, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
    const entry = queue[index];
    if (!entry) return;
    if (needsChoice(entry) && picked == null && /^[1-4]$/.test(event.key)) act("pick", { dataset: { index: Number(event.key) - 1 } });
    else if ((event.key === " " || event.key === "Enter") && phase === "front" && !needsChoice(entry)) act("flip");
    else if (event.key === "Enter" && picked != null) act("next");
    else if (phase === "back" && (event.key === "1" || event.key === "2")) act("rate", { dataset: { correct: event.key === "2" ? "1" : "0" } });
    else return;
    event.preventDefault();
  };

  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  draw();
  return () => {
    root.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
  };
}
