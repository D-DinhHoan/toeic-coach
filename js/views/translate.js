import { weightForRate, NEW_WEIGHT } from "../mastery.js";
import { buildSet, makeTranslation, gradedAttempt, translationQueue, translateStats, gradeAll, GRADED_PARTS } from "../practice.js";
import { gradeAnswer, isOllamaReady, warmUp } from "../grader.js";
import { TAG_VI, escapeHtml, rich, arrow } from "./reading.js";
import { WRITING } from "./writing.js";
import { nextQuestion } from "../motion.js";

const SET_SIZE = 5;
const mean = (ai) => Math.round(((ai.vocab + ai.grammar + ai.context) / 3) * 10) / 10;

const TRANSLATE = {
  part: "translate",
  title: "Dịch câu",
  unit: "câu",
  again: `Dịch ${SET_SIZE} câu nữa`,
  back: "#/reading",
  empty: "Chưa tải được câu dịch. Mở lại app khi có mạng nha.",
  pick: (items, attempts) => buildSet(items, attempts, SET_SIZE),
  stage(item, entry, index) {
    return `
      <section class="review-stage" aria-labelledby="tr-sentence">
        <h1 class="sr-only">Dịch câu ${index + 1}</h1>
        <p id="tr-sentence" class="sentence" lang="en">${escapeHtml(item.en)}</p>
        <p class="readout mono">${escapeHtml(item.id)} · ${escapeHtml(item.level)}${entry ? ` · ${item.tags.map((t) => TAG_VI[t]).join(" · ")}` : ""}</p>
      </section>`;
  },
  input() {
    return `
      <label class="field-label mono" for="tr-input">Bản dịch của bạn</label>
      <textarea id="tr-input" class="tr-input" rows="4" lang="vi" autocomplete="off" spellcheck="false" placeholder="Gõ bản dịch tiếng Việt…"></textarea>
      <p class="answer-hint">Dịch cả câu cho đúng ý, không cần giống từng chữ. Không biết từ nào thì gõ từ đó kèm dấu ?, ví dụ <i lang="en">proposal?</i>, AI sẽ hiểu là bạn chưa biết từ đó.</p>`;
  },
  compare(item, entry) {
    return `
      <div class="tr-compare">
        <p class="mono">Bạn dịch</p>
        <p class="tr-mine">${escapeHtml(entry.attempt.answerText)}</p>
        <p class="mono">Bản dịch chuẩn</p>
        <p class="translation">${escapeHtml(item.reference_vi)}</p>
      </div>
      <p class="explain">${rich(item.note_vi)}</p>`;
  },
  reference(item) {
    return `
      <div class="tr-compare">
        <p class="mono">Bản dịch chuẩn</p>
        <p class="translation">${escapeHtml(item.reference_vi)}</p>
      </div>
      ${item.note_vi ? `<p class="explain">${rich(item.note_vi)}</p>` : ""}`;
  },
  heading: (item) => item.en,
  verdicts: {
    dung: ["Đúng ý", "Hiểu đúng ý chính, lỗi nhỏ không đáng kể."],
    gan_dung: ["Gần đúng", "Đúng khung câu nhưng còn thiếu hoặc sai từ quan trọng."],
    sai: ["Sai nghĩa chính", "Câu dịch hiểu sai ý chính của câu gốc."]
  },
  scores: [["vocab", "Từ vựng"], ["grammar", "Ngữ pháp"], ["context", "Ứng biến"]],
  errorHead: (e) => `<span class="err-span" lang="en">${escapeHtml(e.span)}</span>`,
  errorLine: (e) => `<p class="err-learner">${e.learner ? `Bạn viết: <s>${escapeHtml(e.learner)}</s>` : "Bạn chưa dịch chỗ này"}</p>`,
  aiNote: "AI chạy trên laptop nên đôi khi vẫn chấm lệch. Luôn đối chiếu với bản dịch chuẩn ở trên."
};
const MODES = { translate: TRANSLATE, writing: WRITING };
const modeOf = (attempt) => MODES[attempt.part] || TRANSLATE;
const resultLabel = (ai, mode) => (ai.verdict ? `${mode.verdicts[ai.verdict][0]} · ${mean(ai)}/10` : `${mean(ai)}/10`);

function aiBlock(entry, mode) {
  if (entry.grade === "checking") return `<div class="ai-grade"><p class="mono">Đang tìm AI trên laptop…</p></div>`;
  if (entry.grade === "grading") {
    return `
      <div class="ai-grade is-busy">
        <p class="mono">AI đang chấm · <b class="ai-elapsed">${Math.round((Date.now() - entry.startedAt) / 1000)}</b> / ~${mode === WRITING ? 30 : 15} giây</p>
        ${entry.queue ? "" : `<p class="ai-note">Bài đã được lưu. Bạn sang ${mode.unit} tiếp cũng được, AI vẫn chấm tiếp và tự lưu điểm.</p>`}
      </div>`;
  }
  if (entry.grade === "done") {
    const ai = entry.ai;
    return `
      <div class="ai-grade">
        ${ai.verdict ? `<p class="ai-verdict is-${ai.verdict}"><b>${mode.verdicts[ai.verdict][0]}</b><span>${mode.verdicts[ai.verdict][1]}</span></p>` : ""}
        <dl class="ai-scores">
          ${mode.scores.map(([key, label]) => `<div><dt class="mono">${label}</dt><dd class="mono">${ai[key]}</dd></div>`).join("")}
        </dl>
        ${ai.errors.length ? `<ol class="ai-errors">${ai.errors.map((e) => `
          <li>
            ${mode.errorHead(e)}<span class="mono">${TAG_VI[e.tag] || e.tag}</span>
            ${mode.errorLine(e)}
            <p>${escapeHtml(e.explain_vi)}</p>
          </li>`).join("")}</ol>` : ""}
        ${ai.tip_vi ? `<p class="ai-tip"><span class="mono">Mẹo</span>${escapeHtml(ai.tip_vi)}</p>` : ""}
        <p class="ai-note">${mode.aiNote}</p>
      </div>`;
  }
  return `
    <div class="ai-grade">
      <p class="mono">Chờ chấm</p>
      <p class="ai-note">${escapeHtml(entry.reason || "Bài đã được lưu. Mở app trên laptop có Ollama để AI chấm.")}</p>
    </div>`;
}

export const mountTranslate = (root, options) => mountPractice(root, { ...options, mode: TRANSLATE });
export const mountWriting = (root, options) => mountPractice(root, { ...options, mode: WRITING });

function mountPractice(root, { mode, items, attempts, device, config, onSave }) {
  let queue = mode.pick(items, attempts);
  let entries = [];
  let index = 0;
  let alive = true;

  function questionView(item) {
    const entry = entries[index];
    const last = index === queue.length - 1;
    const answer = !entry
      ? `${mode.input(item)}
        <button type="button" class="primary" data-action="submit">Nộp bài <span class="mono key-hint">Ctrl+Enter</span>${arrow}</button>`
      : `${mode.compare(item, entry)}
        <section class="ai-wrap" aria-live="polite">${aiBlock(entry, mode)}</section>
        <button type="button" class="primary" data-action="next">${last ? "Xem kết quả" : `${mode.unit[0].toUpperCase()}${mode.unit.slice(1)} tiếp`} <span class="mono key-hint">Enter</span>${arrow}</button>`;
    return `
      <div class="review quiz translate ${mode.part}">
        <div class="review-progress">
          <span class="mono">${mode.unit[0].toUpperCase()}${mode.unit.slice(1)} ${index + 1}/${queue.length}</span>
          <div class="track" style="--p:${index / queue.length}"><span class="fill"></span></div>
          <a class="mono link" href="${mode.back}">Dừng</a>
        </div>
        ${mode.stage(item, entry, index)}
        <section class="review-answer">${answer}</section>
      </div>`;
  }

  function summaryView() {
    const graded = entries.filter((e) => e.grade === "done");
    const pending = entries.length - graded.length;
    const average = graded.length ? Math.round((graded.reduce((sum, e) => sum + mean(e.ai), 0) / graded.length) * 10) / 10 : null;
    const title = average == null ? "Xong" : String(average);
    const weight = average == null ? NEW_WEIGHT : weightForRate(average, 10);
    return `
      <section class="soon review-done quiz-done" aria-labelledby="done-title">
        <h1 id="done-title" class="word" style="--w:${weight};--len:${title.length};--wd:110">${title}</h1>
        <p>Bạn vừa làm ${entries.length} ${mode.unit}${graded.length ? `, AI đã chấm ${graded.length} ${mode.unit} (điểm trung bình ${average}/10)` : ""}.${pending ? ` Còn ${pending} ${mode.unit} chờ chấm, mở app trên laptop có Ollama là AI chấm được.` : ""}</p>
        <ol class="quiz-recap">
          ${entries.map((e) => `
            <li class="${e.grade === "done" && e.attempt.correct ? "" : "missed"}">
              <span class="recap-sentence"><span lang="en">${escapeHtml(mode.heading(e.item))}</span><br>${escapeHtml(e.attempt.answerText)}</span>
              <span class="mono">${e.grade === "done" ? resultLabel(e.ai, mode) : e.grade === "grading" ? "Đang chấm" : "Chờ chấm"}</span>
            </li>`).join("")}
        </ol>
        <button type="button" class="primary" data-action="again">${mode.again}${arrow}</button>
        <a class="mono link" href="${mode.back}">Về Reading</a>
      </section>`;
  }

  function draw() {
    if (!alive) return;
    root.innerHTML = !queue.length
      ? `<section class="soon"><p>${mode.empty}</p></section>`
      : index >= queue.length ? summaryView() : questionView(queue[index]);
  }

  function refreshAi(entry) {
    if (!alive) return;
    if (index >= queue.length) return draw();
    if (entries[index] !== entry) return;
    const slot = root.querySelector(".ai-wrap");
    if (slot) slot.innerHTML = aiBlock(entry, mode);
  }

  async function grade(entry) {
    if (device !== "laptop") return;
    entry.grade = "checking";
    refreshAi(entry);
    if (!(await isOllamaReady({ url: config.OLLAMA_URL }))) {
      entry.grade = "pending";
      entry.reason = "Chưa thấy Ollama trên laptop, bài được lưu để chấm sau. Bật Ollama rồi vào lại là chấm được.";
      return refreshAi(entry);
    }
    entry.grade = "grading";
    entry.startedAt = Date.now();
    refreshAi(entry);
    const ticker = setInterval(() => {
      const slot = alive && entries[index] === entry ? root.querySelector(".ai-elapsed") : null;
      if (slot) slot.textContent = Math.round((Date.now() - entry.startedAt) / 1000);
    }, 1000);
    const result = await gradeAnswer(entry.item, entry.attempt.answerText, { url: config.OLLAMA_URL, model: config.MODEL });
    clearInterval(ticker);
    if (result.status === "done") {
      entry.attempt = gradedAttempt(entry.attempt, result.ai);
      entry.ai = result.ai;
      entry.grade = "done";
      onSave(entry.id, entry.attempt);
    } else {
      entry.grade = "pending";
      entry.reason = result.reason;
    }
    refreshAi(entry);
  }

  function submit() {
    const input = root.querySelector("#tr-input");
    const text = input?.value.trim();
    if (!text) {
      input?.focus();
      return;
    }
    const item = queue[index];
    const { id, attempt } = makeTranslation(item, text, device);
    onSave(id, attempt);
    const entry = { id, item, attempt, grade: device === "laptop" ? "checking" : "pending" };
    entries[index] = entry;
    draw();
    root.querySelector(".tr-compare")?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    root.querySelector('[data-action="next"]')?.focus({ preventScroll: true });
    grade(entry);
  }

  function act(action) {
    if (action === "submit" && !entries[index]) submit();
    if (action === "next" && entries[index]) {
      index += 1;
      draw();
      window.scrollTo(0, 0);
      nextQuestion(root);
      root.querySelector("#tr-input")?.focus({ preventScroll: true });
    }
    if (action === "again") {
      queue = mode.pick(items, attempts);
      entries = [];
      index = 0;
      draw();
      window.scrollTo(0, 0);
      nextQuestion(root);
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && root.contains(target)) act(target.dataset.action);
  };
  const onInput = (event) => {
    const counter = mode.count && event.target.id === "tr-input" ? root.querySelector(".word-count") : null;
    if (counter) counter.textContent = mode.count(queue[index], event.target.value);
  };
  const onKey = (event) => {
    if (event.key !== "Enter" || index >= queue.length) return;
    const inInput = event.target.closest?.("textarea");
    if (inInput && (event.ctrlKey || event.metaKey)) act("submit");
    else if (!inInput && entries[index] && !event.ctrlKey && !event.metaKey && !event.altKey) act("next");
    else return;
    event.preventDefault();
  };

  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  document.addEventListener("keydown", onKey);
  draw();
  return () => {
    alive = false;
    root.removeEventListener("click", onClick);
    root.removeEventListener("input", onInput);
    document.removeEventListener("keydown", onKey);
  };
}

const AI_STATE = {
  checking: "Đang tìm AI trên laptop…",
  warming: "Đang nạp model vào máy, lần đầu mất khoảng 10–20 giây…",
  ready: "AI sẵn sàng",
  offline: "Chưa thấy Ollama trên laptop. Bật Ollama rồi bấm Thử lại.",
  phone: "Chấm bài cần laptop có Ollama. Ở đây bạn vẫn xem lại được bài đã chấm."
};

export function mountQueue(root, { items, attempts, device, config, onSave }) {
  const byId = Object.fromEntries(items.map((item) => [item.id, item]));
  const live = {};
  let ai = device === "laptop" ? "checking" : "phone";
  let running = false;
  let stopAsked = false;
  let progress = null;
  let alive = true;

  function rowEntry(job) {
    const extra = live[job.id] || {};
    const a = job.attempt;
    const grade = extra.grade || (a.status === "done" ? "done" : "pending");
    return { ...extra, grade, ai: a.ai, reason: extra.reason, queue: true };
  }

  function rowView(job, open) {
    const item = byId[job.attempt.itemId];
    const mode = modeOf(job.attempt);
    const entry = rowEntry(job);
    const status = entry.grade === "done" ? resultLabel(entry.ai, mode) : entry.grade === "grading" ? "Đang chấm" : "Chờ chấm";
    return `
      <li class="${entry.grade === "done" ? "" : "is-pending"}">
        <details data-id="${job.id}" ${open ? "open" : ""}>
          <summary>
            <span class="queue-text">
              <span class="queue-en" lang="en">${escapeHtml(item ? mode.heading(item) : job.attempt.itemId)}</span>
              <span class="queue-mine">${escapeHtml(job.attempt.answerText)}</span>
            </span>
            <span class="mono queue-status">${status}</span>
          </summary>
          <div class="queue-body">
            ${item ? mode.reference(item) : ""}
            <section class="ai-wrap">${aiBlock(entry, mode)}</section>
          </div>
        </details>
      </li>`;
  }

  function headView(stats) {
    const average = stats.average;
    const weight = average == null ? NEW_WEIGHT : weightForRate(average, 10);
    let action = "";
    if (running) {
      action = `<button type="button" class="secondary wide" data-action="stop" ${stopAsked ? "disabled" : ""}>${stopAsked ? "Sẽ dừng sau bài này" : "Dừng sau bài này"}</button>`;
    } else if (ai === "offline") {
      action = `<button type="button" class="secondary wide" data-action="retry">Thử lại</button>`;
    } else if (ai === "ready" && stats.pending) {
      action = `<button type="button" class="primary" data-action="grade-all">Chấm hết ${stats.pending} bài <span class="mono">~${Math.max(1, Math.round((stats.pending * 15) / 60))} phút</span>${arrow}</button>`;
    }
    const line = running && progress ? `Đang chấm ${progress.at}/${progress.total}` : AI_STATE[ai];
    return `
      <h1 id="queue-title" class="word" style="--w:${weight};--len:8;--wd:72">Chấm bài</h1>
      <p class="readout mono">${stats.pending} chờ chấm · ${stats.graded} đã chấm · ${average == null ? "chưa có điểm" : `TB ${average}/10`} · wght <b>${weight}</b></p>
      <p class="queue-ai${ai === "ready" || running ? " is-ready" : ""}" role="status">${line}</p>
      ${action}`;
  }

  function draw() {
    if (!alive) return;
    const open = new Set([...root.querySelectorAll("details[open]")].map((d) => d.dataset.id));
    const jobs = translationQueue(attempts);
    const stats = translateStats(attempts, GRADED_PARTS);
    root.innerHTML = `
      <section class="soon queue" aria-labelledby="queue-title">
        ${headView(stats)}
        ${jobs.length ? `<ol class="queue-list">${jobs.map((job) => rowView(job, open.has(job.id))).join("")}</ol>`
          : `<p>Chưa có bài dịch hay bài viết nào. Vào Dịch câu hoặc Viết làm vài bài nha.</p>`}
        <a class="mono link" href="#/reading">Về Reading</a>
      </section>`;
  }

  async function connect() {
    if (device !== "laptop") return;
    ai = "checking";
    draw();
    if (!(await isOllamaReady({ url: config.OLLAMA_URL }))) {
      ai = "offline";
      return draw();
    }
    ai = "warming";
    draw();
    ai = (await warmUp({ url: config.OLLAMA_URL, model: config.MODEL })) ? "ready" : "offline";
    draw();
  }

  async function gradeEverything() {
    const jobs = translationQueue(attempts).filter((job) => job.attempt.status === "pending" && byId[job.attempt.itemId]);
    running = true;
    stopAsked = false;
    progress = { at: 0, total: jobs.length };
    let ticker = null;
    const result = await gradeAll(jobs, (job) => {
      return gradeAnswer(byId[job.attempt.itemId], job.attempt.answerText, { url: config.OLLAMA_URL, model: config.MODEL });
    }, {
      shouldStop: () => stopAsked || !alive,
      onUpdate: (job, state, res) => {
        clearInterval(ticker);
        if (state === "grading") {
          progress.at += 1;
          live[job.id] = { grade: "grading", startedAt: Date.now() };
          ticker = setInterval(() => {
            const slot = alive ? root.querySelector(`details[data-id="${job.id}"] .ai-elapsed`) : null;
            if (slot) slot.textContent = Math.round((Date.now() - live[job.id].startedAt) / 1000);
          }, 1000);
        } else if (state === "done") {
          delete live[job.id];
          onSave(job.id, gradedAttempt(job.attempt, res.ai));
        } else {
          live[job.id] = { grade: "pending", reason: res.reason };
        }
        draw();
      }
    });
    clearInterval(ticker);
    running = false;
    progress = null;
    if (result.stopped === "offline") ai = "offline";
    draw();
  }

  const onClick = (event) => {
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "grade-all" && !running && ai === "ready") gradeEverything();
    if (action === "stop" && running) {
      stopAsked = true;
      draw();
    }
    if (action === "retry" && !running) connect();
  };

  root.addEventListener("click", onClick);
  draw();
  connect();
  return () => {
    alive = false;
    root.removeEventListener("click", onClick);
  };
}
