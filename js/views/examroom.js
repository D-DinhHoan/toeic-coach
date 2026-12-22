import { LISTENING, PACE, READING_MINUTES, clock, examItems, examScript, partTitle, setAt } from "../exam.js";
import { castVoices, play } from "../speech.js";
import { weightForRate } from "../mastery.js";
import { arrow, choiceList, docText, escapeHtml, paragraphs, rich, sentence } from "./reading.js";
import { ERROR_VI, LABEL_VI, loadSettings, part2Choices, picks, transcript, voices } from "./listening.js";

const WARN = [10, 1];
const LETTERS = ["A", "B", "C", "D"];
const synth = globalThis.speechSynthesis;
const papers = new Map();
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
function speak(lines, speakers, on = {}) {
  if (voices().length) return play(lines, castVoices(new Set(["M", ...speakers]), synth.getVoices(), picks(loadSettings())), 1, on);
  on.onError?.("no-voice");
  return () => {};
}
const photo = (img) => `content/exams/img/${img}`;
const rangeText = (questions) => (questions.length > 1 ? `${questions[0].n}–${questions.at(-1).n}` : `${questions[0].n}`);
const isListening = (entry) => LISTENING.includes(entry.part);

export async function loadPaper(units) {
  const key = String(units);
  if (!papers.has(key)) papers.set(key, examItems(...await Promise.all(units.map(async (id) => (await fetch(`content/exams/${id}.json`)).json()))));
  return papers.get(key);
}

export function askTwice(button, text) {
  if (button.dataset.sure) return true;
  button.textContent = text;
  button.dataset.sure = "1";
  return false;
}

export function countdown(root, endsAt, onEnd, onTick = () => {}) {
  const time = root.querySelector(".exam-clock");
  let warned = WARN.filter((m) => endsAt - Date.now() <= m * 60000).length;
  if (warned) time.classList.add("is-late");
  time.textContent = clock(endsAt - Date.now());
  const timer = setInterval(() => {
    const left = endsAt - Date.now();
    if (left <= 0) return onEnd();
    time.textContent = clock(left);
    if (warned < WARN.length && left <= WARN[warned] * 60000) {
      root.querySelector('.exam-bar [role="status"]').textContent = `Còn ${WARN[warned]} phút`;
      time.classList.add("is-late");
      warned += 1;
    }
    onTick();
  }, 1000);
  return () => clearInterval(timer);
}

export function mountLobby(root, { title, units, intro, last, onStart }) {
  const size = units.length;
  let items = null;
  let alive = true;
  let quiet = () => {};
  root.innerHTML = `
    <section class="soon exam-hub" aria-labelledby="lobby-title">
      <h1 id="lobby-title" class="word" style="--w:${weightForRate(last?.correct, last?.total)};--len:${title.length};--wd:100">${title}</h1>
      <p>${intro} Ngồi chỗ yên tĩnh, đeo tai nghe rồi làm một mạch.</p>
      <dl class="lobby-parts">
        <div><dt>Listening</dt><dd class="mono">${50 * size} câu, khoảng ${20 * size} phút</dd><dd>Mỗi bài phát đúng một lần rồi tự qua bài sau. Không dừng, không tua lại được.</dd></div>
        <div><dt>Reading</dt><dd class="mono">${50 * size} câu, ${clock(READING_MINUTES * size * 60000)}</dd><dd>Đồng hồ chạy ngay khi hết Listening. Chuyển qua lại giữa các câu thoải mái, hết giờ thì tự nộp.</dd></div>
      </dl>
      <div class="exam-actions">
        <button type="button" class="secondary" data-act="sound">Thử loa${icon("play")}</button>
        <button type="button" class="primary" data-act="start" disabled>Đang tải đề…</button>
      </div>
      <p class="answer-hint" role="status"></p>
    </section>`;
  const start = root.querySelector('[data-act="start"]');
  const sound = root.querySelector('[data-act="sound"]');
  const note = root.querySelector('[role="status"]');
  const sync = () => {
    if (!items) return;
    const mute = !voices().length;
    start.disabled = false;
    start.innerHTML = `${mute ? "Chỉ làm Reading" : "Vào thi"}${arrow}`;
    sound.disabled = mute;
    note.textContent = mute ? "Máy này chưa có giọng đọc tiếng Anh nên chỉ làm được phần Reading. Mở bằng Chrome trên laptop để làm cả hai phần." : "";
  };
  async function load() {
    start.disabled = true;
    try {
      const loaded = await loadPaper(units);
      await Promise.all(loaded.filter((x) => x.part === "part1").map(({ item }) => Object.assign(new Image(), { src: photo(item.img) }).decode()));
      items = loaded;
      if (alive) sync();
    } catch {
      if (!alive) return;
      note.textContent = "Chưa tải được đề. Kiểm tra mạng rồi thử lại nha.";
      start.disabled = false;
      start.textContent = "Tải lại đề";
    }
  }
  const onClick = (event) => {
    const act = event.target.closest("[data-act]")?.dataset.act;
    if (act === "sound") {
      quiet();
      note.textContent = "Đang đọc thử. Nghe chưa rõ thì chỉnh âm lượng hoặc đổi giọng ở trang Listening.";
      quiet = speak([{ speaker: "W", text: "This is a sound check. Can you hear me clearly?", pause: 400 }, { speaker: "M", text: "Yes, I can hear you very well.", pause: 0 }], ["W"], { onError: (error) => { note.textContent = ERROR_VI[error] || "Không phát được âm thanh."; } });
    }
    if (act === "start" && !items) load();
    else if (act === "start") onStart(items, { readingOnly: !voices().length });
  };
  root.addEventListener("click", onClick);
  synth?.addEventListener("voiceschanged", sync);
  load();
  return () => {
    alive = false;
    quiet();
    root.removeEventListener("click", onClick);
    synth?.removeEventListener("voiceschanged", sync);
  };
}

function answerButtons(q, value) {
  const letters = LETTERS.slice(0, q.choices.length);
  const button = (l, body) => `<button type="button" data-n="${q.n}" data-letter="${l}" aria-pressed="${value === l}">${body}</button>`;
  if (["part1", "part2"].includes(q.part)) return `<div class="exam-letters">${letters.map((l) => button(l, l)).join("")}</div>`;
  return `<ol class="choices">${letters.map((l, i) => `<li>${button(l, `<span class="mono">${l}</span><span class="choice-text" lang="en">${escapeHtml(q.choices[i])}</span>`)}</li>`).join("")}</ol>`;
}

function stageHtml(entry, cur) {
  const { item, part, questions } = entry;
  if (part === "part1") return `<img class="exam-photo" src="${photo(item.img)}" alt="Ảnh của câu ${questions[0].n}">`;
  if (part === "part5") return `<p class="sentence" lang="en">${sentence(item)}</p>`;
  if (part === "part6" || part === "part7") {
    return item.docs.map((doc, i) => `<section class="doc"><p class="doc-label mono">${escapeHtml(doc.label)}${item.docs.length > 1 ? ` · ${i + 1}/${item.docs.length}` : ""}</p>
      <div lang="en">${part === "part6" ? docText(doc.text, { questions }, cur, {}) : paragraphs(escapeHtml(doc.text))}</div></section>`).join("");
  }
  const text = rangeText(questions);
  return `<p class="word exam-number" style="--w:100;--len:${Math.max(3, text.length)}" aria-hidden="true">${text}</p>`;
}

export function mountRoom(root, { draft, save, submit, drop }) {
  let alive = true;
  let items = [];
  let shown = null;
  let quiet = () => {};
  let stopClock = () => {};
  let watchdog;
  let lock;
  const $ = (selector) => root.querySelector(selector);
  const at = (n) => items.findIndex((x) => x.questions.some((q) => q.n === n));
  const phase = () => draft.numbers.filter((n) => isListening(items[at(n)]) === !draft.endsAt);
  const chosen = () => phase().filter((n) => value(n) !== "-").length;
  const value = (n) => draft.answers[draft.numbers.indexOf(n)];

  function message(text, buttons) {
    quiet();
    clearTimeout(watchdog);
    shown = null;
    root.innerHTML = `<section class="soon exam-gate"><h1 class="answer-title">${escapeHtml(draft.title)}</h1><p role="status">${text}</p><div class="exam-actions">${buttons}</div></section>`;
  }

  function counts() {
    const [n, total] = [chosen(), phase().length];
    const send = $('[data-act="submit"]');
    $(".exam-count").textContent = `Đã chọn ${n}/${total}`;
    if (!draft.endsAt) return;
    $(".exam-bar .track").style.setProperty("--p", n / total);
    send.textContent = "Nộp bài";
    delete send.dataset.sure;
  }

  function mark() {
    root.querySelectorAll(".exam-q").forEach((el) => el.classList.toggle("is-current", Number(el.dataset.n) === draft.cur));
    root.querySelectorAll(".exam-strip button").forEach((b) => {
      const picked = value(Number(b.dataset.jump));
      b.classList.toggle("is-fixed", picked !== "-");
      b.setAttribute("aria-current", String(Number(b.dataset.jump) === draft.cur));
      b.setAttribute("aria-label", `Câu ${b.dataset.jump}, ${picked === "-" ? "còn trống" : `đã chọn ${picked}`}`);
    });
    const strip = $(".exam-strip");
    const cell = strip?.querySelector('[aria-current="true"]');
    if (cell) strip.scrollTo({ left: cell.offsetLeft - strip.offsetLeft - strip.clientWidth / 2, top: cell.offsetTop - strip.offsetTop - 46 });
  }

  function frame() {
    const reading = Boolean(draft.endsAt);
    root.innerHTML = `
      <section class="exam-run exam-room${reading ? " is-reading" : ""}" aria-labelledby="run-title">
        <h1 id="run-title" class="sr-only">${escapeHtml(draft.title)}, phần ${reading ? "Reading" : "Listening"}</h1>
        <div class="exam-bar">
          <span class="exam-clock" ${reading ? `role="timer" aria-label="Thời gian còn lại"` : ""}></span>
          <span class="mono exam-count"></span>
          ${reading ? `<button type="button" class="primary" data-act="submit">Nộp bài</button>` : `<span class="mono exam-now" role="status"></span>`}
          <div class="track"><span class="fill"></span></div>
          ${reading ? `<p class="sr-only" role="status"></p>` : ""}
        </div>
        ${reading ? `<nav class="fix-strip exam-strip" aria-label="Các câu Reading">${items.filter((x) => !isListening(x)).flatMap((x) => x.questions).map((q) => `<button type="button" data-jump="${q.n}">${q.n}</button>`).join("")}</nav>` : ""}
        <div class="exam-body"></div>
      </section>`;
    counts();
  }

  function paint(entry) {
    const reading = Boolean(draft.endsAt);
    const texts = ["part6", "part7"].includes(entry.part);
    const list = phase();
    const cur = entry.questions.find((q) => q.n === draft.cur);
    shown = entry;
    $(".exam-body").className = `exam-body is-${entry.part}`;
    $(".exam-body").innerHTML = `
      <article class="exam-stage${texts ? " passage" : ""}" ${texts ? `tabindex="0" aria-label="Bài đọc"` : ""}>${stageHtml(entry, cur)}</article>
      <div class="exam-questions">
        ${entry.questions.map((q) => `
          <section class="exam-q" data-n="${q.n}" tabindex="-1" aria-label="Câu ${q.n}">
            <h2 class="question"><span class="mono">${q.n}</span>${q.prompt && q.part !== "part5" ? `<span lang="en">${escapeHtml(q.prompt)}</span>` : q.part === "part6" ? "<span>Chỗ trống</span>" : ""}</h2>
            ${answerButtons(q, value(q.n))}
          </section>`).join("")}
        ${reading ? `<div class="exam-steps"><button type="button" class="secondary" data-step="-1" ${draft.cur === list[0] ? "disabled" : ""}>Câu trước</button><button type="button" class="secondary" data-step="1" ${draft.cur === list.at(-1) ? "disabled" : ""}>Câu tiếp${arrow}</button></div>` : ""}
        <p class="answer-hint key-hint mono">${reading ? "Phím A–D để chọn, ← → để chuyển câu" : entry.questions.length > 1 ? "Phím A–D để chọn, ↑ ↓ để đổi câu" : `Phím A–${LETTERS[entry.questions[0].choices.length - 1]} để chọn`}</p>
        <button type="button" class="link exam-drop" data-act="drop">Bỏ bài này</button>
      </div>`;
    mark();
  }

  function go(n, focus) {
    const entry = items[at(n)];
    if (!entry || !phase().includes(n)) return;
    draft.cur = n;
    save(draft);
    const same = shown === entry;
    if (!same) {
      paint(entry);
      if (scrollY > 0) window.scrollTo(0, 0);
    } else {
      if (entry.part === "part6") {
        const top = $(".exam-stage").scrollTop;
        $(".exam-stage").innerHTML = stageHtml(entry, entry.questions.find((q) => q.n === n));
        $(".exam-stage").scrollTop = top;
      }
      mark();
      root.querySelectorAll("[data-step]").forEach((b) => { b.disabled = n === (b.dataset.step === "1" ? phase().at(-1) : phase()[0]); });
    }
    const target = $(`.exam-q[data-n="${n}"]`);
    if (focus) target.focus({ preventScroll: true });
    if (same || entry.questions[0].n !== n) target.scrollIntoView({ block: "nearest" });
  }

  function pick(n, letter) {
    const q = shown?.questions.find((x) => x.n === n);
    if (!q || LETTERS.indexOf(letter) >= q.choices.length) return false;
    draft.answers = setAt(draft.answers, draft.numbers.indexOf(n), letter);
    root.querySelectorAll(`button[data-n="${n}"]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.letter === letter)));
    draft.cur = n;
    const following = !draft.endsAt && shown.questions.find((x) => x.n === n + 1);
    save(draft);
    counts();
    if (following) go(n + 1);
    else mark();
    return true;
  }

  function resume(problem) {
    const entry = items[at(draft.cur)];
    message(problem || `Phần Listening đang dừng. Bấm nghe tiếp thì app phát lại từ đầu bài ở câu ${rangeText(entry.questions)}, kết quả sẽ ghi là có ngắt quãng.`, `
      <button type="button" class="primary" data-act="resume">Nghe tiếp từ câu ${entry.questions[0].n}${arrow}</button>
      ${problem ? `<button type="button" class="secondary" data-act="skip">Bỏ Listening, qua Reading</button>` : ""}
      <button type="button" class="link exam-drop" data-act="drop">Bỏ bài này</button>`);
  }

  function listen(entry) {
    draft.cur = entry.questions[0].n;
    draft.heard = true;
    save(draft);
    if (!$(".exam-room")) frame();
    paint(entry);
    navigator.wakeLock?.request("screen").then((held) => { lock?.release(); lock = held; if (!alive || draft.endsAt) held.release(); }, () => {});
    const lines = examScript(entry);
    const first = entry.questions[0].n;
    const total = phase().length;
    const fail = (error) => { if (alive) resume(ERROR_VI[error] || "Âm thanh bị ngắt giữa chừng. Kiểm tra loa rồi nghe tiếp nha."); };
    $(".exam-clock").textContent = `${rangeText(entry.questions)}/${total}`;
    $(".exam-bar .track").style.setProperty("--p", (first - 1) / total);
    quiet = speak(lines, entry.item.speakers, {
      onLine: (i) => {
        clearTimeout(watchdog);
        watchdog = setTimeout(fail, lines[i].text.length * 130 + lines[i].pause + 12000);
        $(".exam-number")?.style.setProperty("--w", 100 + Math.round((i / (lines.length - 1)) * 800));
        $(".exam-now").textContent = lines[i].n ? `Trả lời câu ${lines[i].n}` : partTitle(entry.part);
        root.querySelectorAll(".exam-q").forEach((el) => el.classList.toggle("is-asked", Number(el.dataset.n) === lines[i].n));
      },
      onEnd: () => {
        clearTimeout(watchdog);
        const next = items[items.indexOf(entry) + 1];
        if (isListening(next)) listen(next);
        else read(true);
      },
      onError: fail
    });
  }

  function read(fresh) {
    lock?.release();
    if (fresh) {
      draft.endsAt = Date.now() + READING_MINUTES * draft.units.length * 60000;
      draft.cur = items.find((x) => !isListening(x)).questions[0].n;
      save(draft);
      quiet = speak([{ speaker: "M", text: "This is the end of the Listening test. Turn to Part 5.", pause: 0 }], []);
    }
    frame();
    paint(items[at(draft.cur)]);
    let seen = Date.now();
    stopClock = countdown(root, draft.endsAt, submit, () => {
      draft.seconds[shown.part] += Math.min(60, (Date.now() - seen) / 1000);
      seen = Date.now();
      save(draft);
    });
  }

  async function open() {
    message("Đang tải đề…", "");
    try {
      items = await loadPaper(draft.units);
    } catch {
      if (alive) message("Chưa tải được đề. Câu đã chọn vẫn còn trên máy. Kiểm tra mạng rồi thử lại nha.", `<button type="button" class="primary" data-act="open">Tải lại đề</button>`);
      return;
    }
    if (!alive) return;
    if (draft.endsAt) read();
    else if (draft.heard) resume();
    else listen(items[0]);
  }

  const onClick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { act, n, letter, jump, step } = button.dataset;
    if (letter) pick(Number(n), letter);
    if (jump) go(Number(jump), true);
    if (step) go(draft.cur + Number(step), true);
    if (act === "open") open();
    if (act === "resume") { draft.interrupted = true; listen(items[at(draft.cur)]); }
    if (act === "skip") { draft.interrupted = true; read(true); }
    if (act === "submit" && (chosen() === phase().length || askTwice(button, `Còn trống ${phase().length - chosen()} câu. Nộp luôn?`))) submit();
    if (act === "drop" && askTwice(button, "Bấm lần nữa để xóa bài này")) drop();
  };
  const onKey = (event) => {
    if (!shown || event.metaKey || event.ctrlKey || event.altKey) return;
    const move = (draft.endsAt ? { ArrowRight: 1, ArrowLeft: -1 } : { ArrowDown: 1, ArrowUp: -1 })[event.key];
    if (move && (draft.endsAt || shown.questions.some((q) => q.n === draft.cur + move))) go(draft.cur + move, true);
    else if (!/^[a-d]$/i.test(event.key) || !pick(draft.cur, event.key.toUpperCase())) return;
    event.preventDefault();
  };
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  open();
  return () => {
    alive = false;
    quiet();
    stopClock();
    clearTimeout(watchdog);
    lock?.release();
    root.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
  };
}

export function paceText(exam, part) {
  return PACE[part] && exam.seconds?.[part] ? ` · ${clock(exam.seconds[part] * 1000)}, mốc ${clock(PACE[part] * exam.units.length * 1000)}` : "";
}

export function mountReview(box, { exam, items }) {
  const all = items.flatMap((entry) => entry.questions.map((q) => ({ q, entry, i: exam.numbers.indexOf(q.n) }))).filter((x) => x.i >= 0);
  const right = ({ i }) => exam.answers[i] === exam.key[i];
  const missed = all.filter((x) => !right(x));
  let list = missed.length ? missed : all;
  let at = 0;
  let quiet = null;

  function body({ q, entry: { item, part, questions } }, picked) {
    const choices = choiceList(q, picked);
    if (part === "part1") return `<img class="exam-photo" src="${photo(item.img)}" alt="Ảnh của câu ${q.n}">${part2Choices(q, picked)}`;
    if (part === "part2") return `<p class="question" lang="en">${escapeHtml(q.question)}</p><p>${escapeHtml(q.question_vi)}</p>${part2Choices(q, picked)}`;
    if (part === "part5") return `<p class="question" lang="en">${sentence(q, picked < 0 ? q.answer : picked)}</p><p>${escapeHtml(q.translation_vi)}</p>${choices}`;
    const title = q.prompt ? `<p class="question" lang="en">${escapeHtml(q.prompt)}</p>` : "";
    const source = part === "part3" || part === "part4" ? `<p class="doc-label mono">${LABEL_VI[item.label]}</p>${transcript(item)}`
      : `<div class="passage" tabindex="0" aria-label="Bài đọc">${item.docs.map((doc) => `<section class="doc"><p class="doc-label mono">${escapeHtml(doc.label)}</p><div lang="en">${part === "part6"
        ? docText(doc.text, { questions }, q, Object.fromEntries(questions.map((x) => { const mine = "ABCD".indexOf(exam.answers[exam.numbers.indexOf(x.n)]); return [x.id, mine < 0 ? x.answer : mine]; })))
        : paragraphs(escapeHtml(doc.text))}</div></section>`).join("")}
        <details class="passage-tr"><summary class="mono">Bản dịch cả bài</summary>${item.translation_vi.map((t) => paragraphs(escapeHtml(t))).join("<hr>")}</details></div>`;
    return `${title}<p>${escapeHtml(q.translation_vi)}</p>${choices}${source}`;
  }

  function draw() {
    const x = list[at];
    const mine = exam.answers[x.i];
    box.innerHTML = `
      <div class="section-head"><h2 id="fix-title">Xem lại từng câu</h2><div class="speed" role="group" aria-label="Lọc câu"><button type="button" data-list="missed" aria-pressed="${list === missed}" ${missed.length ? "" : "disabled"}>Sai ${missed.length}</button><button type="button" data-list="all" aria-pressed="${list === all}">Tất cả</button></div></div>
      <div class="fix-strip">${list.map((y, i) => `<button type="button" data-at="${i}" class="${right(y) ? "is-fixed" : ""}" aria-current="${i === at}" aria-label="Câu ${y.q.n}, ${right(y) ? "đúng" : "sai"}">${y.q.n}</button>`).join("")}</div>
      <div class="fix-card">
        <p class="fix-answer"><span class="fix-n">Câu ${x.q.n}, ${partTitle(x.q.part)}</span>${right(x) ? "" : mine === "-" ? `<span class="fix-blank">Bỏ trống</span>` : `<s aria-label="Bạn chọn ${mine}">${mine}</s>`}<b aria-label="Đáp án ${exam.key[x.i]}">${exam.key[x.i]}</b></p>
        <p class="explain">${rich(x.q.explain_vi)}</p>
        ${isListening(x.entry) && synth ? `<button type="button" class="secondary" data-listen>Nghe lại${icon("play")}</button>` : ""}
        ${body(x, "ABCD".indexOf(mine))}
        ${at < list.length - 1 ? `<button type="button" class="primary" data-at="${at + 1}">Câu tiếp${arrow}</button>` : ""}
      </div>`;
    const strip = box.querySelector(".fix-strip");
    strip.scrollTop = strip.querySelector('[aria-current="true"]').offsetTop - strip.offsetTop - 46;
  }

  function hush() {
    quiet?.();
    quiet = null;
  }

  function show(index) {
    hush();
    at = index;
    draw();
    box.querySelector('[aria-current="true"]').focus({ preventScroll: true });
  }

  const onClick = (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    if (button.dataset.list) { list = button.dataset.list === "all" ? all : missed; show(0); }
    if (button.dataset.at) {
      const forward = button.classList.contains("primary");
      show(Number(button.dataset.at));
      if (forward) box.scrollIntoView({ block: "start" });
    }
    if ("listen" in button.dataset) {
      const playing = Boolean(quiet);
      hush();
      const reset = () => { quiet = null; if (button.isConnected) button.innerHTML = `Nghe lại${icon("play")}`; };
      reset();
      if (playing) return;
      const { entry } = list[at];
      button.innerHTML = `Dừng${icon("stop")}`;
      quiet = speak(examScript({ ...entry, opens: false }).map((line) => ({ ...line, pause: Math.min(line.pause, 1200) })), entry.item.speakers, { onEnd: reset, onError: () => { reset(); button.textContent = "Không phát được, bấm lại"; } });
    }
  };
  box.addEventListener("click", onClick);
  draw();
  return {
    stop: () => { hush(); box.removeEventListener("click", onClick); },
    jump: (part) => { list = missed; show(Math.max(0, missed.findIndex((x) => x.q.part === part))); box.scrollIntoView({ block: "start" }); }
  };
}
