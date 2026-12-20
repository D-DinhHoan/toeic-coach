import { weightForRate, widthForWord } from "../mastery.js";
import { buildSet, partStats, makeAttempt } from "../practice.js";

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const rich = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
const arrow = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;
const LETTERS = ["A", "B", "C", "D"];
const SET_SIZE = 10;
const TAG_VI = {
  voice: "Chủ động / bị động", "disguised-opener": "Đảo ngữ đầu câu", conditional: "Câu điều kiện", causative: "Nhờ, sai khiến",
  polysemy: "Từ nhiều nghĩa", vocab: "Từ vựng công sở", scope: "Phạm vi", structure: "Ngữ pháp câu"
};

function hubView(items, attempts) {
  const stats = partStats(attempts, "part5");
  const weight = weightForRate(stats.correct, stats.answered);
  const rate = stats.answered ? Math.round((stats.correct / stats.answered) * 100) : null;
  return `
    <section class="soon reading-hub" aria-labelledby="hub-title">
      <h1 id="hub-title" class="word" style="--w:${weight};--len:6;--wd:${widthForWord("Part 5")}">Part 5</h1>
      <p class="readout mono">Đã làm ${stats.done}/${items.length} câu · ${rate == null ? "chưa có điểm" : `đúng ${rate}%`} · wght <b>${weight}</b></p>
      <p>Chọn từ điền vào chỗ trống. Mỗi bài ${SET_SIZE} câu, câu chưa làm và câu từng sai được ưu tiên. Sai câu nào thì có giải thích tiếng Việt ngay câu đó.</p>
      <a class="primary" href="#/reading/part5">Làm ${SET_SIZE} câu <span class="mono">~5 phút</span>${arrow}</a>
      <ul>
        <li><span>Part 6 · 7</span><span class="mono">Sắp có · bước 9</span></li>
        <li><span>Dịch câu, AI chấm</span><span class="mono">Sắp có · bước 10</span></li>
      </ul>
    </section>`;
}

function sentence(q, picked) {
  let gap = `<span class="gap" aria-label="chỗ trống"></span>`;
  if (picked != null) {
    const wrong = picked !== q.answer ? `<s>${escapeHtml(q.choices[picked])}</s> ` : "";
    gap = `<span class="gap is-filled">${wrong}<b>${escapeHtml(q.choices[q.answer])}</b></span>`;
  }
  const [before, after] = q.prompt.split("___");
  return `${escapeHtml(before)}${gap}${escapeHtml(after)}`;
}

function choiceList(q, picked) {
  return `
    <ol class="choices" aria-label="Chọn đáp án">
      ${q.choices.map((choice, index) => {
        const state = picked == null ? "" : index === q.answer ? "is-right" : index === picked ? "is-wrong" : "is-dim";
        return `<li><button type="button" class="${state}" data-action="pick" data-index="${index}" ${picked != null ? "disabled" : ""}>
          <span class="mono">${LETTERS[index]}</span><span class="choice-text" lang="en">${escapeHtml(choice)}</span></button></li>`;
      }).join("")}
    </ol>`;
}

export function mountReading(root, { part, items, attempts, device, onSave }) {
  if (part !== "part5") {
    root.innerHTML = hubView(items, attempts);
    return null;
  }
  const queue = buildSet(items, attempts, SET_SIZE);
  const results = [];
  let index = 0;
  let picked = null;

  function questionView(q) {
    const last = index === queue.length - 1;
    const answer = picked == null
      ? `<p class="answer-hint key-hint mono">Phím A–D hoặc 1–4 để chọn</p>`
      : `
        <p class="feedback" role="status">${picked === q.answer ? "Chuẩn rồi!" : `Chưa đúng. Đáp án là <b lang="en">${escapeHtml(q.choices[q.answer])}</b>.`}</p>
        <p class="explain">${rich(q.explain_vi)}</p>
        <button type="button" class="primary" data-action="next">${last ? "Xem kết quả" : "Câu tiếp"} <span class="mono key-hint">Enter</span>${arrow}</button>`;
    return `
      <div class="review quiz">
        <div class="review-progress">
          <span class="mono">Câu ${index + 1}/${queue.length}</span>
          <div class="track" style="--p:${index / queue.length}"><span class="fill"></span></div>
          <a class="mono link" href="#/reading">Dừng</a>
        </div>
        <section class="review-stage" aria-labelledby="quiz-sentence">
          <h1 class="sr-only">Part 5, câu ${index + 1}</h1>
          <p id="quiz-sentence" class="sentence" lang="en">${sentence(q, picked)}</p>
          ${picked == null ? "" : `<p class="translation">${escapeHtml(q.translation_vi)}</p>`}
          <p class="readout mono">${escapeHtml(q.id)} · ${escapeHtml(q.level)}${picked == null ? "" : ` · ${q.tags.map((t) => TAG_VI[t]).join(" · ")}`}</p>
        </section>
        <section class="review-answer" aria-live="polite">
          ${choiceList(q, picked)}
          ${answer}
        </section>
      </div>`;
  }

  function summaryView() {
    const correct = results.filter((r) => r.correct).length;
    const score = `${correct}/${results.length}`;
    return `
      <section class="soon review-done quiz-done" aria-labelledby="done-title">
        <h1 id="done-title" class="word" style="--w:${weightForRate(correct, results.length)};--len:${score.length};--wd:110">${score}</h1>
        <p>${correct === results.length ? "Không sai câu nào, đỉnh thật!" : `Đúng ${correct} câu. Những câu sai sẽ được ưu tiên quay lại ở bài sau.`}</p>
        <ol class="quiz-recap">
          ${results.map(({ q, picked: p, correct: ok }) => `
            <li class="${ok ? "" : "missed"}">
              <span class="recap-sentence" lang="en">${sentence(q, p)}</span>
              <span class="mono">${ok ? "Đúng" : TAG_VI[q.tags[0]]}</span>
            </li>`).join("")}
        </ol>
        <button type="button" class="primary" data-action="again">Làm ${SET_SIZE} câu nữa${arrow}</button>
        <a class="mono link" href="#/reading">Về Reading</a>
      </section>`;
  }

  function draw() {
    root.innerHTML = !queue.length
      ? `<section class="soon"><p>Chưa tải được câu hỏi Part 5. Mở lại app khi có mạng nha.</p></section>`
      : index >= queue.length ? summaryView() : questionView(queue[index]);
  }

  function act(action, target) {
    const q = queue[index];
    if (action === "pick" && q && picked == null) {
      const chosen = Number(target.dataset.index);
      if (!(chosen >= 0 && chosen < q.choices.length)) return;
      picked = chosen;
      const { id, attempt } = makeAttempt(q, chosen, device);
      onSave(id, attempt);
      results.push({ q, picked: chosen, correct: attempt.correct });
      draw();
      const next = root.querySelector('[data-action="next"]');
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    if (action === "next" && picked != null) {
      index += 1;
      picked = null;
      draw();
      window.scrollTo(0, 0);
      root.querySelector("button, .primary")?.focus({ preventScroll: true });
    }
    if (action === "again") {
      queue.splice(0, queue.length, ...buildSet(items, attempts, SET_SIZE));
      results.length = 0;
      index = 0;
      draw();
      window.scrollTo(0, 0);
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && root.contains(target)) act(target.dataset.action, target);
  };
  const onKey = (event) => {
    if (event.target.closest?.("input, textarea") || event.metaKey || event.ctrlKey || event.altKey || !queue[index]) return;
    const key = event.key.toUpperCase();
    const choice = /^[1-4]$/.test(key) ? Number(key) - 1 : LETTERS.indexOf(key);
    if (picked == null && choice >= 0) act("pick", { dataset: { index: choice } });
    else if (event.key === "Enter" && picked != null) act("next");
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
