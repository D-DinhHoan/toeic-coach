import { weightForRate, widthForWord } from "../mastery.js";
import { buildSet, partStats, makeAttempt, passageAttempts, flatten, translateStats, GRADED_PARTS } from "../practice.js";
import { lessonForQuestion } from "../grammar.js";
import { nextQuestion } from "../motion.js";

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
export const rich = (text) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");
export const arrow = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;
export function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
const LETTERS = ["A", "B", "C", "D"];
export const TAG_VI = {
  voice: "Chủ động / bị động", "disguised-opener": "Đảo ngữ đầu câu", conditional: "Câu điều kiện", causative: "Nhờ, sai khiến",
  polysemy: "Từ nhiều nghĩa", vocab: "Từ vựng công sở", scope: "Phạm vi", structure: "Ngữ pháp câu",
  insert: "Chèn câu", detail: "Tìm chi tiết", inference: "Suy luận", purpose: "Mục đích bài",
  wh: "Câu hỏi Wh-", yesno: "Câu hỏi Yes/No", request: "Đề nghị, nhờ vả", statement: "Câu trần thuật", choice: "Câu hỏi lựa chọn",
  photo: "Tả tranh", gist: "Ý chính", next: "Việc sắp làm", implied: "Hàm ý câu nói",
  tense: "Thì động từ", article: "Mạo từ", spelling: "Chính tả", task: "Yêu cầu đề"
};
const PARTS = {
  part5: { title: "Part 5", size: 10, cta: "Làm 10 câu", time: "~5 phút", desc: "Điền từ vào câu. Câu chưa làm và câu từng sai được ưu tiên." },
  part6: { title: "Part 6", size: 2, cta: "Làm 2 đoạn", time: "~6 phút", passages: true, desc: "Điền vào đoạn văn: 4 chỗ trống mỗi đoạn, trong đó có một chỗ phải chèn cả câu." },
  part7: { title: "Part 7", size: 2, cta: "Làm 2 bài", time: "~8 phút", passages: true, desc: "Đọc e-mail, thông báo, quảng cáo rồi trả lời câu hỏi. Có bài kép phải ghép thông tin từ hai văn bản." }
};

export function focusPool(all, focus) {
  const has = (item) => (item.questions || [item]).some((q) => q.tags?.includes(focus));
  return TAG_VI[focus] && all.some(has) ? all.filter(has) : all;
}
export const focusLabel = (focus) => (TAG_VI[focus] ? ` · ${TAG_VI[focus]}` : "");

const questionCount = (part, pool) => (PARTS[part].passages ? pool.reduce((n, p) => n + p.questions.length, 0) : pool.length);

function hubView(content, attempts) {
  const rows = Object.entries(PARTS).map(([part, cfg]) => {
    const stats = partStats(attempts, part);
    const weight = weightForRate(stats.correct, stats.answered);
    const rate = stats.answered ? `đúng ${Math.round((stats.correct / stats.answered) * 100)}%` : "chưa có điểm";
    return `
      <li>
        <a class="part-row" href="#/reading/${part}">
          <h2 class="word" style="--w:${weight};--wd:${widthForWord(cfg.title)}">${cfg.title}</h2>
          <p class="readout mono">Đã làm ${stats.done}/${questionCount(part, content[part])} câu · ${rate} · wght <b>${weight}</b></p>
          <p class="part-desc">${cfg.desc}</p>
          <span class="part-cta mono">${cfg.cta} · ${cfg.time}${arrow}</span>
        </a>
      </li>`;
  }).join("");
  const tr = translateStats(attempts);
  const trWeight = tr.average == null ? weightForRate(0, 0) : weightForRate(tr.average, 10);
  const translateRow = `
      <li>
        <a class="part-row" href="#/reading/translate">
          <h2 class="word" style="--w:${trWeight};--wd:${widthForWord("Dịch câu")}">Dịch câu</h2>
          <p class="readout mono">Đã dịch ${tr.done}/${content.translate.length} câu · ${tr.pending} chờ chấm · ${tr.average == null ? "chưa có điểm" : `TB ${tr.average}/10`} · wght <b>${trWeight}</b></p>
          <p class="part-desc">Dịch câu công sở sang tiếng Việt. Nộp là thấy ngay bản dịch chuẩn, AI trên laptop chấm 3 cột điểm và chỉ ra lỗi.</p>
          <span class="part-cta mono">Dịch 5 câu · ~8 phút${arrow}</span>
        </a>
      </li>`;
  const wr = translateStats(attempts, ["writing"]);
  const wrWeight = wr.average == null ? weightForRate(0, 0) : weightForRate(wr.average, 10);
  const writingRow = `
      <li>
        <a class="part-row" href="#/reading/writing">
          <h2 class="word" style="--w:${wrWeight};--wd:${widthForWord("Viết")}">Viết</h2>
          <p class="readout mono">Tùy chọn · đã viết ${wr.done}/${content.writing.length} đề · ${wr.pending} chờ chấm · ${wr.average == null ? "chưa có điểm" : `TB ${wr.average}/10`} · wght <b>${wrWeight}</b></p>
          <p class="part-desc">Viết câu theo 2 từ cho sẵn, trả lời e-mail, nêu ý kiến. Nộp là thấy bài mẫu, AI trên laptop chỉ lỗi và cách sửa.</p>
          <span class="part-cta mono">Viết 3 bài · ~15 phút${arrow}</span>
        </a>
      </li>`;
  const all = translateStats(attempts, GRADED_PARTS);
  return `
    <section class="soon reading-hub" aria-labelledby="hub-title">
      <h1 id="hub-title" class="sr-only">Reading</h1>
      <ol class="parts">${rows}${translateRow}${writingRow}</ol>
      ${all.done ? `<a class="primary queue-link" href="#/reading/queue">${all.pending ? `Chấm ${all.pending} bài đang chờ` : "Xem lại bài đã chấm"}${arrow}</a>` : ""}
    </section>`;
}

export function filledGap(q, picked) {
  const wrong = picked !== q.answer ? `<s>${escapeHtml(q.choices[picked])}</s> ` : "";
  return `<span class="gap is-filled">${wrong}<b>${escapeHtml(q.choices[q.answer])}</b></span>`;
}

export function sentence(q, picked) {
  const gap = picked == null ? `<span class="gap" aria-label="chỗ trống"></span>` : filledGap(q, picked);
  const [before, after] = q.prompt.split("___");
  return `${escapeHtml(before)}${gap}${escapeHtml(after)}`;
}

export const paragraphs = (html) => html.split("\n\n").map((para) => `<p>${para.replace(/\n/g, "<br>")}</p>`).join("");

export function docText(text, passage, current, answers) {
  const html = escapeHtml(text).replace(/\[(\d)\]/g, (_, n) => {
    const q = passage.questions[Number(n) - 1];
    if (answers[q.id] != null) return filledGap(q, answers[q.id]);
    return `<span class="gap blank${q.id === current?.id ? " is-current" : ""}" aria-label="chỗ trống ${q.n ?? n}"><span class="mono">${q.n ?? n}</span></span>`;
  });
  return paragraphs(html);
}

export function choiceList(q, picked) {
  return `
    <ol class="choices" aria-label="Chọn đáp án">
      ${q.choices.map((choice, index) => {
        const state = picked == null ? "" : index === q.answer ? "is-right" : index === picked ? "is-wrong" : "is-dim";
        return `<li><button type="button" class="${state}" data-action="pick" data-index="${index}" ${picked != null ? "disabled" : ""}>
          <span class="mono">${LETTERS[index]}</span><span class="choice-text" lang="en">${escapeHtml(choice)}</span></button></li>`;
      }).join("")}
    </ol>`;
}

const blankNumber = (q) => q.id.split("-").pop();

function recapLine(q, picked) {
  if (!q.passage) return sentence(q, picked);
  const label = q.prompt ? escapeHtml(q.prompt) : `${escapeHtml(q.passage.docs[0].label)}, chỗ trống ${blankNumber(q)}:`;
  return `${label} ${filledGap(q, picked)}`;
}

export function mountReading(root, { part, focus, content, attempts, device, onSave }) {
  const cfg = PARTS[part];
  if (!cfg) {
    root.innerHTML = hubView(content, attempts);
    return null;
  }
  const pool = focusPool(content[part] || [], focus);
  const pick = () => (cfg.passages ? flatten(buildSet(pool, passageAttempts(pool, attempts), cfg.size)) : buildSet(pool, attempts, cfg.size));
  const queue = pick();
  const results = [];
  const answers = {};
  let index = 0;
  let picked = null;

  function progress() {
    return `
      <div class="review-progress">
        <span class="mono">Câu ${index + 1}/${queue.length}${focusLabel(focus)}</span>
        <div class="track" style="--p:${index / queue.length}"><span class="fill"></span></div>
        <a class="mono link" href="#/reading">Dừng</a>
      </div>`;
  }

  function feedbackBlock(q) {
    if (picked == null) return `<p class="answer-hint key-hint mono">Phím A–D hoặc 1–4 để chọn</p>`;
    const last = index === queue.length - 1;
    const lesson = picked !== q.answer && lessonForQuestion(q);
    return `
      <p class="feedback" role="status">${picked === q.answer ? "Chuẩn rồi!" : `Chưa đúng. Đáp án là <b lang="en">${q.passage ? LETTERS[q.answer] : escapeHtml(q.choices[q.answer])}</b>.`}</p>
      ${q.passage ? `<p class="translation">${escapeHtml(q.translation_vi)}</p>` : ""}
      <p class="explain">${rich(q.explain_vi)}</p>
      ${lesson ? `<a class="mono link relearn" href="#/grammar/${lesson.id}">Học lại: ${lesson.title} (${lesson.sub})</a>` : ""}
      <button type="button" class="primary" data-action="next">${last ? "Xem kết quả" : "Câu tiếp"} <span class="mono key-hint">Enter</span>${arrow}</button>`;
  }

  function readout(q) {
    const level = q.level || q.passage.level;
    return `<p class="readout mono">${escapeHtml(q.id)} · ${escapeHtml(level)}${picked == null ? "" : ` · ${q.tags.map((t) => TAG_VI[t]).join(" · ")}`}</p>`;
  }

  function sentenceView(q) {
    return `
      <div class="review quiz">
        ${progress()}
        <section class="review-stage" aria-labelledby="quiz-sentence">
          <h1 class="sr-only">${cfg.title}, câu ${index + 1}</h1>
          <p id="quiz-sentence" class="sentence" lang="en">${sentence(q, picked)}</p>
          ${picked == null ? "" : `<p class="translation">${escapeHtml(q.translation_vi)}</p>`}
          ${readout(q)}
        </section>
        <section class="review-answer" aria-live="polite">
          ${choiceList(q, picked)}
          ${feedbackBlock(q)}
        </section>
      </div>`;
  }

  function passageView(q) {
    const p = q.passage;
    const done = p.questions.every((x) => answers[x.id] != null);
    const docs = p.docs.map((doc, i) => `
      <section class="doc">
        <p class="doc-label mono">${escapeHtml(doc.label)}${p.docs.length > 1 ? ` · ${i + 1}/${p.docs.length}` : ""}</p>
        <div lang="en">${docText(doc.text, p, q, answers)}</div>
      </section>`).join("");
    const translation = done ? `
      <details class="passage-tr">
        <summary class="mono">Bản dịch cả bài</summary>
        ${p.translation_vi.map((t) => t.split("\n\n").map((para) => `<p>${escapeHtml(para).replace(/\n/g, "<br>")}</p>`).join("")).join("<hr>")}
      </details>` : "";
    return `
      <div class="review quiz passage-quiz">
        ${progress()}
        <div class="passage-stage">
          <article class="passage" data-id="${p.id}" tabindex="0" aria-label="Đoạn văn">${docs}${translation}</article>
          <section class="quiz-panel" aria-live="polite">
            ${readout(q)}
            <h1 class="question" ${q.prompt ? `lang="en"` : ""}>${q.prompt ? escapeHtml(q.prompt) : `Chỗ trống ${blankNumber(q)}`}</h1>
            ${choiceList(q, picked)}
            ${feedbackBlock(q)}
          </section>
        </div>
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
              <span class="recap-sentence" lang="en">${recapLine(q, p)}</span>
              <span class="mono">${ok ? "Đúng" : TAG_VI[q.tags[0]]}</span>
            </li>`).join("")}
        </ol>
        <button type="button" class="primary" data-action="again">${cfg.cta} nữa${arrow}</button>
        <a class="mono link" href="#/reading">Về Reading</a>
      </section>`;
  }

  function draw() {
    const before = root.querySelector(".passage");
    const keep = before ? { id: before.dataset.id, top: before.scrollTop } : null;
    const q = queue[index];
    root.innerHTML = !queue.length
      ? `<section class="soon"><p>Chưa tải được bài ${cfg.title}. Mở lại app khi có mạng nha.</p></section>`
      : !q ? summaryView() : q.passage ? passageView(q) : sentenceView(q);
    const box = root.querySelector(".passage");
    if (!box) return;
    if (keep?.id === box.dataset.id) box.scrollTop = keep.top;
    const gap = box.querySelector(".is-current");
    if (gap && box.scrollHeight > box.clientHeight) box.scrollTop = gap.offsetTop - box.clientHeight / 3;
  }

  function act(action, target) {
    const q = queue[index];
    if (action === "pick" && q && picked == null) {
      const chosen = Number(target.dataset.index);
      if (!(chosen >= 0 && chosen < q.choices.length)) return;
      picked = chosen;
      answers[q.id] = chosen;
      const { id, attempt } = makeAttempt(q, chosen, device);
      onSave(id, attempt);
      results.push({ q, picked: chosen, correct: attempt.correct });
      draw();
      const next = root.querySelector('[data-action="next"]');
      next?.focus({ preventScroll: true });
      next?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
    if (action === "next" && picked != null) {
      const samePassage = q.passage && queue[index + 1]?.passage === q.passage;
      index += 1;
      picked = null;
      draw();
      if (!samePassage) window.scrollTo(0, 0);
      nextQuestion(root, samePassage ? ".quiz-panel > *" : undefined);
      root.querySelector(".choices button, .primary")?.focus({ preventScroll: true });
    }
    if (action === "again") {
      queue.splice(0, queue.length, ...pick());
      results.length = 0;
      for (const key of Object.keys(answers)) delete answers[key];
      index = 0;
      draw();
      window.scrollTo(0, 0);
      nextQuestion(root);
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && root.contains(target)) act(target.dataset.action, target);
  };
  const onKey = (event) => {
    if (event.target.closest?.("input, textarea, summary") || event.metaKey || event.ctrlKey || event.altKey || !queue[index]) return;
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
