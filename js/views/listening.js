import { weightForRate, widthForWord } from "../mastery.js";
import { buildSet, partStats, makeAttempt, passageAttempts, flatten } from "../practice.js";
import { loadLocal, saveLocal } from "../state.js";
import { RATES, englishVoices, castVoices, scriptFor, play } from "../speech.js";
import { TAG_VI, escapeHtml, rich, arrow, choiceList, filledGap, focusPool, focusLabel } from "./reading.js";
import { nextQuestion } from "../motion.js";

const PARTS = {
  part2: { title: "Part 2", size: 10, cta: "Nghe 10 câu", time: "~5 phút", desc: "Nghe một câu hỏi và ba câu đáp, chọn câu đáp hợp lý. Giống đề thật: không in chữ, chỉ có A, B, C." },
  part3: { title: "Part 3", size: 2, sets: true, cta: "Nghe 2 hội thoại", time: "~6 phút", desc: "Hội thoại công sở 2–3 người, mỗi bài 3 câu hỏi. Đọc trước câu hỏi rồi mới nghe." },
  part4: { title: "Part 4", size: 2, sets: true, cta: "Nghe 2 bài nói", time: "~6 phút", desc: "Một người nói: tin nhắn thoại, thông báo, bản tin, chuyến tham quan. Mỗi bài 3 câu hỏi." }
};
const SPEAKER_VI = { W: "Nữ", M: "Nam", W2: "Nữ 2", M2: "Nam 2" };
export const LABEL_VI = { Conversation: "Hội thoại", Voicemail: "Tin nhắn thoại", Announcement: "Thông báo", Meeting: "Cuộc họp", "News report": "Bản tin", Tour: "Tham quan", Workshop: "Workshop", Speech: "Bài phát biểu" };
const SAMPLE = [
  { speaker: "W", text: "Hi, did the supplier send the invoice?", pause: 500 },
  { speaker: "M", text: "Yes, it arrived this morning.", pause: 0 }
];
export const ERROR_VI = {
  "no-voice": "Chưa thấy giọng đọc tiếng Anh nào trên máy. Đợi vài giây rồi bấm lại nha.",
  "not-allowed": "Trình duyệt chặn tự phát. Bấm Nghe để phát.",
  network: "Giọng này cần mạng. Chọn giọng khác ở trang Listening.",
  "synthesis-failed": "Giọng này không đọc được. Chọn giọng khác ở trang Listening."
};
const synth = globalThis.speechSynthesis;
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
export const loadSettings = () => ({ voiceW: "", voiceM: "", rate: 1, ...loadLocal("settings") });
export const picks = (settings) => ({ W: settings.voiceW, M: settings.voiceM });
export const voices = () => (synth ? englishVoices(synth.getVoices()) : []);

export const voiceOptions = (chosen) => voices().map((v) => `<option value="${escapeHtml(v.name)}" ${v.name === chosen ? "selected" : ""}>${escapeHtml(v.name.split(" - ")[0])} · ${escapeHtml(v.lang)}${v.localService ? "" : " · cần mạng"}</option>`).join("");

function speedButtons(rate) {
  return `<div class="speed" role="group" aria-label="Tốc độ đọc">${RATES.map((r) =>
    `<button type="button" class="mono" data-action="rate" data-rate="${r}" aria-pressed="${r === rate}">${r}×</button>`).join("")}</div>`;
}

function castLine(cast) {
  return Object.entries(cast).map(([speaker, role]) => `${SPEAKER_VI[speaker]}: ${escapeHtml(role.voice?.name.split(" - ")[0] || "giọng mặc định")}${role.pitch < 1 ? " (hạ giọng)" : role.pitch > 1 ? " (nâng giọng)" : ""}`).join(" · ");
}

function settingsBlock(settings) {
  if (!synth) return `<section class="voice-settings"><p class="answer-hint">Trình duyệt này không có giọng đọc. Mở app bằng Chrome nha.</p></section>`;
  const list = voices();
  const options = (chosen) => `<option value="">Tự chọn</option>${voiceOptions(chosen)}`;
  return `
    <section class="voice-settings" aria-labelledby="voice-title">
      <h2 id="voice-title" class="settings-title">Giọng đọc</h2>
      ${list.length ? `
        <label class="field-label mono" for="voice-w">Giọng nữ</label>
        <select id="voice-w" class="voice-pick" data-action="voice" data-gender="W">${options(settings.voiceW)}</select>
        <label class="field-label mono" for="voice-m">Giọng nam</label>
        <select id="voice-m" class="voice-pick" data-action="voice" data-gender="M">${options(settings.voiceM)}</select>
        <p class="voice-help">Điện thoại Android thường chỉ có giọng nữ, nên app hạ giọng cho vai nam. Muốn có giọng nam thật: vào Cài đặt › Chuyển văn bản thành giọng nói › Google › Cài đặt dữ liệu giọng nói › English, chọn một giọng nam cho một vùng (ví dụ United Kingdom), rồi chọn vùng đó ở ô Giọng nam.</p>` : `
        <p class="answer-hint">Máy chưa có giọng tiếng Anh. Trên Android: Cài đặt › Chuyển văn bản thành giọng nói › tải gói English.</p>`}
      <p class="field-label mono">Tốc độ</p>
      ${speedButtons(settings.rate)}
      <button type="button" class="secondary" data-action="sample">Nghe thử hai giọng${icon("play")}</button>
      <p class="readout mono">${list.length ? `${castLine(castVoices(["W", "M"], synth.getVoices(), picks(settings)))} · ` : ""}lưu trên máy này</p>
    </section>`;
}

function hubView(content, attempts, settings) {
  const rows = Object.entries(PARTS).map(([part, cfg]) => {
    const stats = partStats(attempts, part);
    const weight = weightForRate(stats.correct, stats.answered);
    const total = cfg.sets ? (content[part] || []).reduce((n, t) => n + t.questions.length, 0) : (content[part] || []).length;
    const rate = stats.answered ? `đúng ${Math.round((stats.correct / stats.answered) * 100)}%` : "chưa có điểm";
    return `
      <li>
        <a class="part-row" href="#/listening/${part}">
          <h2 class="word" style="--w:${weight};--wd:${widthForWord(cfg.title)}">${cfg.title}</h2>
          <p class="readout mono">Đã làm ${stats.done}/${total} câu · ${rate} · wght <b>${weight}</b></p>
          <p class="part-desc">${cfg.desc}</p>
          <span class="part-cta mono">${cfg.cta} · ${cfg.time}${arrow}</span>
        </a>
      </li>`;
  }).join("");
  return `
    <section class="soon reading-hub listening-hub" aria-labelledby="hub-title">
      <h1 id="hub-title" class="sr-only">Listening</h1>
      <ol class="parts">${rows}</ol>
      ${settingsBlock(settings)}
    </section>`;
}

function mountHub(root, { content, attempts }) {
  const settings = loadSettings();
  let stop = null;
  const draw = () => { root.innerHTML = hubView(content, attempts, settings); };
  const save = () => saveLocal("settings", settings);
  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (!target || !root.contains(target)) return;
    if (target.dataset.action === "rate") {
      settings.rate = Number(target.dataset.rate);
      save();
      root.querySelectorAll('[data-action="rate"]').forEach((b) => b.setAttribute("aria-pressed", String(b === target)));
    }
    if (target.dataset.action === "sample") {
      stop?.();
      stop = play(SAMPLE, castVoices(["W", "M"], synth.getVoices(), picks(settings)), settings.rate);
    }
  };
  const onChange = (event) => {
    if (event.target.dataset.action !== "voice") return;
    settings[event.target.dataset.gender === "M" ? "voiceM" : "voiceW"] = event.target.value;
    save();
    root.querySelector(".voice-settings .readout").innerHTML = `${castLine(castVoices(["W", "M"], synth.getVoices(), picks(settings)))} · lưu trên máy này`;
  };
  const onVoices = () => { if (!root.querySelector(".voice-pick")) draw(); };
  root.addEventListener("click", onClick);
  root.addEventListener("change", onChange);
  synth?.addEventListener("voiceschanged", onVoices);
  draw();
  return () => {
    stop?.();
    root.removeEventListener("click", onClick);
    root.removeEventListener("change", onChange);
    synth?.removeEventListener("voiceschanged", onVoices);
  };
}

const itemOf = (q) => q.passage || q;
const blank = `<span class="gap" aria-hidden="true"></span>`;

export function part2Choices(q, picked) {
  return `
    <ol class="choices listen-choices" aria-label="Chọn câu đáp">
      ${q.choices.map((choice, index) => {
        const state = picked == null ? "" : index === q.answer ? "is-right" : index === picked ? "is-wrong" : "is-dim";
        const body = picked == null
          ? `<span class="choice-text">${blank}<span class="sr-only">Câu đáp ${"ABCD"[index]}</span></span>`
          : `<span class="choice-text"><span lang="en">${escapeHtml(choice)}</span><span class="choice-vi">${escapeHtml(q.choices_vi[index])}</span></span>`;
        return `<li><button type="button" class="${state}" data-action="pick" data-index="${index}" ${picked != null ? "disabled" : ""}><span class="mono">${"ABCD"[index]}</span>${body}</button></li>`;
      }).join("")}
    </ol>`;
}

export function transcript(item) {
  return `
    <div class="transcript">
      <p class="doc-label mono">Transcript</p>
      ${item.lines.map((line) => `
        <p class="line"><span class="mono speaker">${SPEAKER_VI[line.speaker]}</span><span class="line-en" lang="en">${escapeHtml(line.text)}</span><span class="line-vi">${escapeHtml(line.vi)}</span></p>`).join("")}
    </div>`;
}

export function mountListening(root, { part, focus, content, attempts, device, onSave }) {
  const cfg = PARTS[part];
  if (!cfg) return mountHub(root, { content, attempts });
  const settings = loadSettings();
  const pool = focusPool(content[part] || [], focus);
  const pick = () => (cfg.sets ? flatten(buildSet(pool, passageAttempts(pool, attempts), cfg.size)) : buildSet(pool, attempts, cfg.size));
  const queue = pick();
  const results = [];
  const answers = {};
  let index = 0;
  let picked = null;
  let stop = null;
  let listen = { status: "idle", line: 0, total: 0, error: "" };

  function playerStatus() {
    if (!synth) return "Trình duyệt này không có giọng đọc";
    if (listen.status === "playing") {
      const lines = scriptFor(itemOf(queue[index]));
      return `Đang đọc ${listen.line + 1}/${lines.length} · ${SPEAKER_VI[lines[listen.line].speaker]}`;
    }
    if (listen.status === "error") return listen.error;
    if (listen.status === "stopped") return "Đã dừng";
    return listen.status === "done" ? "Nghe xong" : "Chưa nghe";
  }

  function playerView() {
    const playing = listen.status === "playing";
    const label = playing ? "Dừng" : ["done", "stopped"].includes(listen.status) ? "Nghe lại" : "Nghe";
    return `
      <div class="player">
        <button type="button" class="primary play" data-action="play" ${synth ? "" : "disabled"}>${icon(playing ? "stop" : "play")}<span class="play-label">${label}</span><span class="mono key-hint">P</span></button>
        <div class="player-meta">
          <p class="mono player-status" role="status">${escapeHtml(playerStatus())}</p>
          <div class="track" style="--p:${listen.total ? (listen.line + (listen.status === "done" ? 1 : 0)) / listen.total : 0}"><span class="fill"></span></div>
        </div>
        ${speedButtons(settings.rate)}
      </div>`;
  }

  function syncPlayer() {
    const player = root.querySelector(".player");
    if (!player) return;
    const focused = player.contains(document.activeElement) ? document.activeElement.dataset.action : null;
    player.outerHTML = playerView();
    if (focused) root.querySelector(`.player [data-action="${focused}"]${focused === "rate" ? `[data-rate="${settings.rate}"]` : ""}`)?.focus({ preventScroll: true });
  }

  function startPlay() {
    stop?.();
    if (!synth) return;
    const item = itemOf(queue[index]);
    const lines = scriptFor(item);
    listen = { status: "playing", line: 0, total: lines.length, error: "" };
    stop = play(lines, castVoices(item.speakers, synth.getVoices(), picks(settings)), settings.rate, {
      onLine: (line) => { listen.line = line; syncPlayer(); },
      onEnd: () => { listen.status = "done"; syncPlayer(); },
      onError: (error) => { listen = { ...listen, status: "error", error: ERROR_VI[error] || `Không phát được (${error}).` }; syncPlayer(); }
    });
    syncPlayer();
  }

  function stopPlay() {
    stop?.();
    stop = null;
    if (listen.status === "playing") listen.status = "stopped";
  }

  function progress() {
    return `
      <div class="review-progress">
        <span class="mono">Câu ${index + 1}/${queue.length}${focusLabel(focus)}</span>
        <div class="track" style="--p:${index / queue.length}"><span class="fill"></span></div>
        <a class="mono link" href="#/listening">Dừng</a>
      </div>`;
  }

  function readout(q) {
    const item = itemOf(q);
    return `<p class="readout mono">${escapeHtml(q.id)} · ${escapeHtml(item.level)}${picked == null ? "" : ` · ${q.tags.map((t) => TAG_VI[t]).join(" · ")}`}</p>`;
  }

  function feedbackBlock(q) {
    if (picked == null) return `<p class="answer-hint key-hint mono">Phím ${q.passage ? "A–D hoặc 1–4" : "A–C hoặc 1–3"} để chọn · P để nghe</p>`;
    const last = index === queue.length - 1;
    return `
      <p class="feedback" role="status">${picked === q.answer ? "Chuẩn rồi!" : `Chưa đúng. Đáp án là <b>${"ABCD"[q.answer]}</b>.`}</p>
      ${q.passage ? `<p class="translation">${escapeHtml(q.translation_vi)}</p>` : ""}
      <p class="explain">${rich(q.explain_vi)}</p>
      <button type="button" class="primary" data-action="next">${last ? "Xem kết quả" : "Câu tiếp"} <span class="mono key-hint">Enter</span>${arrow}</button>`;
  }

  function part2View(q) {
    return `
      <div class="review quiz listen-quiz">
        ${progress()}
        <section class="review-stage listen-stage">
          <h1 class="sr-only">${cfg.title}, câu ${index + 1}</h1>
          ${playerView()}
          ${picked == null
            ? `<p class="listen-hint">Nghe một câu hỏi và ba câu đáp A, B, C. Chữ chỉ hiện sau khi bạn chọn.</p>`
            : `<p class="sentence listen-question" lang="en">${escapeHtml(q.question)}</p><p class="translation">${escapeHtml(q.question_vi)}</p>`}
          ${readout(q)}
        </section>
        <section class="review-answer" aria-live="polite">
          ${part2Choices(q, picked)}
          ${feedbackBlock(q)}
        </section>
      </div>`;
  }

  function setView(q) {
    const item = q.passage;
    const done = item.questions.every((x) => answers[x.id] != null);
    const people = item.speakers.length > 1 ? ` · ${item.speakers.length} người nói` : "";
    const preview = `
      <ol class="listen-questions" aria-label="Câu hỏi của bài này">
        ${item.questions.map((x, n) => `<li class="${x.id === q.id ? "is-current" : ""}"><span class="mono">${n + 1}</span><span lang="en">${escapeHtml(x.prompt)}</span></li>`).join("")}
      </ol>`;
    return `
      <div class="review quiz passage-quiz listen-quiz">
        ${progress()}
        <div class="passage-stage">
          <article class="passage listen-script" data-id="${item.id}" aria-label="Bài nghe">
            <p class="doc-label mono">${LABEL_VI[item.label] || escapeHtml(item.label)}${people}</p>
            ${playerView()}
            ${done ? transcript(item) : `${preview}<p class="listen-hint">Transcript hiện sau khi bạn trả lời hết 3 câu.</p>`}
          </article>
          <section class="quiz-panel" aria-live="polite">
            ${readout(q)}
            <h1 class="question" lang="en">${escapeHtml(q.prompt)}</h1>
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
        <p>${correct === results.length ? "Nghe không sót câu nào, đỉnh thật!" : `Đúng ${correct} câu. Câu sai sẽ được ưu tiên quay lại ở bài sau.`}</p>
        <ol class="quiz-recap">
          ${results.map(({ q, picked: p, correct: ok }) => `
            <li class="${ok ? "" : "missed"}">
              <span class="recap-sentence" lang="en">${escapeHtml(q.prompt || q.question)} ${filledGap(q, p)}</span>
              <span class="mono">${ok ? "Đúng" : TAG_VI[q.tags[0]]}</span>
            </li>`).join("")}
        </ol>
        <button type="button" class="primary" data-action="again">${cfg.cta} nữa${arrow}</button>
        <a class="mono link" href="#/listening">Về Listening</a>
      </section>`;
  }

  function draw() {
    const q = queue[index];
    root.innerHTML = !queue.length
      ? `<section class="soon"><p>Chưa tải được bài ${cfg.title}. Mở lại app khi có mạng nha.</p></section>`
      : !q ? summaryView() : q.passage ? setView(q) : part2View(q);
  }

  const canAutoplay = () => navigator.userActivation?.hasBeenActive !== false;

  function act(action, target) {
    const q = queue[index];
    if (action === "play" && q) {
      if (listen.status === "playing") {
        stopPlay();
        syncPlayer();
      } else startPlay();
    }
    if (action === "rate") {
      settings.rate = Number(target.dataset.rate);
      saveLocal("settings", settings);
      if (listen.status === "playing") startPlay();
      else syncPlayer();
    }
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
      const sameItem = queue[index + 1] && itemOf(queue[index + 1]) === itemOf(q);
      index += 1;
      picked = null;
      if (!sameItem) {
        stopPlay();
        listen = { status: "idle", line: 0, total: 0, error: "" };
      }
      draw();
      if (!sameItem) window.scrollTo(0, 0);
      if (!sameItem && queue[index] && canAutoplay()) startPlay();
      nextQuestion(root, sameItem ? ".quiz-panel > *" : undefined);
      root.querySelector(".choices button, .primary")?.focus({ preventScroll: true });
    }
    if (action === "again") {
      stopPlay();
      queue.splice(0, queue.length, ...pick());
      results.length = 0;
      for (const key of Object.keys(answers)) delete answers[key];
      index = 0;
      picked = null;
      listen = { status: "idle", line: 0, total: 0, error: "" };
      draw();
      window.scrollTo(0, 0);
      if (canAutoplay()) startPlay();
      nextQuestion(root);
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && root.contains(target)) act(target.dataset.action, target);
  };
  const onKey = (event) => {
    if (event.target.closest?.("input, textarea, select, summary") || event.metaKey || event.ctrlKey || event.altKey || !queue[index]) return;
    const key = event.key.toUpperCase();
    const max = queue[index].choices.length;
    const choice = /^[1-4]$/.test(key) ? Number(key) - 1 : "ABCD".indexOf(key);
    if (key === "P") act("play");
    else if (picked == null && choice >= 0 && choice < max && key.length === 1) act("pick", { dataset: { index: choice } });
    else if (event.key === "Enter" && picked != null) act("next");
    else return;
    event.preventDefault();
  };

  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  draw();
  if (queue.length && canAutoplay()) startPlay();
  return () => {
    stopPlay();
    root.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
  };
}
