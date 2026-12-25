import { weightForRate, widthForWord } from "../mastery.js";
import { TOPICS, GROUPS, LESSON_SIZE, topicStats, suggestTopic, buildRun, segments, gradeExercise, grammarAttempt, plain, loadLesson } from "../grammar.js";
import { weakestTag, tagIndex } from "../quick.js";
import { castVoices, play } from "../speech.js";
import { loadLocal } from "../state.js";
import { escapeHtml, rich, arrow, sentence, choiceList, TAG_VI } from "./reading.js";
import { nextQuestion } from "../motion.js";

const synth = globalThis.speechSynthesis;
const KIND_VI = { choose: "Chọn đáp án", type: "Gõ dạng đúng", fix: "Tìm và sửa lỗi" };
const wordTitle = (tag, id, text, s) => `<${tag} id="${id}" class="word" style="--w:${weightForRate(s.correct, s.done)};--len:${text.length};--wd:${widthForWord(text)}">${escapeHtml(text)}</${tag}>`;
const countText = (s) => (s.mastered ? `Đã nắm · ${s.correct}/${LESSON_SIZE}` : s.done ? `Đúng ${s.correct}/${LESSON_SIZE}` : "Chưa làm");

function reason({ topic, weak }, s) {
  if (weak) return `Bạn đang sai <b>${weak.wrong}/${weak.total}</b> câu dạng ${TAG_VI[weak.tag] || weak.tag}. Học lại từ gốc rồi làm tiếp nha.`;
  if (s.done) return `Bạn đang đúng <b>${s.correct}/${LESSON_SIZE}</b> câu. Đúng từ 10 câu là nắm.`;
  return topic.priority === 1 ? "Dạng này bạn từng vấp ở bài test đầu vào." : "Dạng này hay gặp ở Part 5, bạn chưa làm câu nào.";
}

function hubView(content, attempts) {
  const stats = topicStats(attempts);
  const next = suggestTopic(attempts, weakestTag(attempts, tagIndex(content)));
  const groups = GROUPS.map((name, g) => {
    const list = TOPICS.filter((t) => t.group === g);
    return `
      <section aria-labelledby="gr-${g}">
        <div class="section-head"><h2 id="gr-${g}">${name}</h2><span class="mono">Nắm ${list.filter((t) => stats[t.id].mastered).length}/${list.length}</span></div>
        <ul class="gr-list">
          ${list.map((t) => `<li><a href="#/grammar/${t.id}">
            <span class="gr-name" style="--w:${weightForRate(stats[t.id].correct, stats[t.id].done)}">${t.title}</span>
            <span class="gr-sub">${t.sub}</span>
            <span class="mono${stats[t.id].mastered ? " is-mastered" : ""}">${countText(stats[t.id])}</span></a></li>`).join("")}
        </ul>
      </section>`;
  }).join("");
  return `
    <div class="grammar">
      <h1 class="sr-only">Ngữ pháp</h1>
      <section class="gr-next" aria-labelledby="gr-next">
        ${next ? `
        ${wordTitle("h2", "gr-next", next.topic.title, stats[next.topic.id])}
        <p class="gr-lead">${next.topic.sub}</p>
        <p class="next-why">${reason(next, stats[next.topic.id])}</p>
        <a class="primary" href="#/grammar/${next.topic.id}">Học bài này · 5 phút${arrow}</a>` : `
        <h2 id="gr-next" class="word" style="--w:900;--len:5;--wd:110">16/16</h2>
        <p class="next-why">Nắm đủ 16 chủ điểm rồi. Mở lại bài nào cũng được, làm sai nhiều thì bài đó quay về chưa nắm.</p>`}
      </section>
      <div class="gr-groups">${groups}</div>
    </div>`;
}

const at = (value) => ((value + 10) / 20) * 100;

function timelineView(rows) {
  return `
    <div class="timeline">
      <p class="tl-now mono" aria-hidden="true"><span>Quá khứ</span><b>Bây giờ</b><span>Tương lai</span></p>
      ${rows.map((row) => `
      <div class="tl-row">
        <p class="tl-label">${escapeHtml(row.label_vi)}</p>
        <p class="tl-en" lang="en">${rich(row.en)}</p>
        <div class="tl-axis${row.marks.length > 1 ? " has-up" : ""}">
          ${row.marks.map((m, i) => {
            const from = at(m.from);
            const to = m.kind === "point" ? from : at(m.to);
            const mid = (from + to) / 2;
            return `<span class="tl-${m.kind}" style="left:${from}%;width:${to - from}%"></span><span class="tl-text${i % 2 ? " is-up" : ""}" style="left:${mid}%;transform:translateX(-${mid}%)">${escapeHtml(m.label_vi)}</span>`;
          }).join("")}
        </div>
      </div>`).join("")}
    </div>`;
}

function contrastView(pair) {
  return `<ul class="contrast">${pair.map((c) => `
    <li><p class="contrast-en" lang="en">${rich(c.en)}</p><p>${rich(c.vi)}</p><p class="contrast-note">${rich(c.note_vi)}</p></li>`).join("")}</ul>`;
}

function lessonView(topic, lesson, s) {
  const block = (title, body) => `<section><h2>${title}</h2><div>${body}</div></section>`;
  const cta = `<a class="primary" href="#/grammar/${topic.id}/run">Làm 6 câu · 5 phút${arrow}</a>`;
  return `
    <article class="lesson" aria-labelledby="lesson-title">
      <header>
        ${wordTitle("h1", "lesson-title", topic.title, s)}
        <p class="gr-lead">${topic.sub}</p>
        <p class="lesson-links mono"><span>${countText(s)}</span><a class="link" href="#/grammar/${topic.id}/run">Làm bài luôn</a><a class="link" href="#/grammar">Các chủ điểm</a></p>
      </header>
      ${block("Khi nào dùng", `<p class="lesson-idea">${rich(lesson.idea_vi)}</p>`)}
      ${lesson.timeline ? block("Trên trục thời gian", timelineView(lesson.timeline)) : block("Hai câu dễ lẫn", contrastView(lesson.contrast))}
      ${block("Công thức", `<dl class="forms">${lesson.forms.map((f) => `<div><dt>${escapeHtml(f.label_vi)}</dt><dd class="form-rule">${rich(f.formula)}</dd><dd lang="en">${rich(f.example)}</dd></div>`).join("")}</dl>`)}
      ${block("Dấu hiệu trong đề", `<ul class="signals">${lesson.signals.map((x) => `<li>${rich(x)}</li>`).join("")}</ul>`)}
      ${block("Ví dụ", `<ol class="examples">${lesson.examples.map((e, i) => `<li><p lang="en">${rich(e.en)}</p><p class="example-vi">${rich(e.vi)}</p>
        ${synth ? `<button type="button" data-action="play" data-index="${i}" aria-label="Nghe câu ${i + 1}"><svg aria-hidden="true"><use href="#i-play"/></svg></button>` : ""}</li>`).join("")}</ol>`)}
      ${block("Bẫy hay sai", `<ul class="traps">${lesson.traps.map((t) => `<li><p lang="en"><s>${rich(t.wrong)}</s></p><p class="trap-right" lang="en">${rich(t.right)}</p><p class="explain">${rich(t.why_vi)}</p></li>`).join("")}</ul>${cta}`)}
    </article>`;
}

const filled = (before, wrong, right) => `${escapeHtml(before)}<span class="gap is-filled">${wrong ? `<s>${escapeHtml(wrong)}</s> ` : ""}<b>${escapeHtml(right)}</b></span>`;

const rightText = (q, r) => q.accept.find((a) => r.correct && plain(a) === plain(r.text)) || q.accept[0];

function exerciseHtml(q, r, slot) {
  if (q.kind === "choose") return sentence(q, r ? r.index : null);
  if (q.kind === "type") {
    const [before, after] = q.prompt.split("___");
    return r ? `${filled(before, r.correct ? "" : r.text, rightText(q, r))}${escapeHtml(after.replace(/^ \([^)]+\)/, ""))}`
      : `${escapeHtml(before)}<span class="gap" aria-label="chỗ trống"></span>${escapeHtml(after).replace(/\([^)]+\)/, (hint) => `<span class="hint">${hint}</span>`)}`;
  }
  return segments(q.prompt).map((s) => {
    if (s.slot == null) return escapeHtml(s.text);
    if (!r) return `<button type="button" class="slot" data-action="slot" data-index="${s.slot}" aria-pressed="${s.slot === slot}">${escapeHtml(s.text)}</button>`;
    return s.slot === q.wrong ? filled("", s.text, rightText(q, r)) : escapeHtml(s.text);
  }).join("");
}

function verdictText(q, r) {
  const right = `<b lang="en">${q.kind === "choose" ? escapeHtml(q.choices[q.answer]) : q.accept.slice(0, 2).map(escapeHtml).join("</b> hoặc <b lang=\"en\">")}</b>`;
  if (r.correct) return "Chuẩn rồi!";
  if (q.kind === "choose") return `Chưa đúng. Đáp án là ${right}.`;
  if (q.kind === "type") return `Bạn gõ <s lang="en">${escapeHtml(r.text)}</s>. Đúng là ${right}.`;
  if (r.spot) return `Tìm đúng chỗ sai, nhưng <s lang="en">${escapeHtml(r.text)}</s> chưa đúng. Sửa thành ${right}.`;
  const texts = segments(q.prompt).filter((s) => s.slot != null).map((s) => escapeHtml(s.text));
  return `Sai chỗ rồi: <i lang="en">${texts[r.index]}</i> vốn đúng. Phần sai là <s lang="en">${texts[q.wrong]}</s>, sửa thành ${right}.`;
}

export function mountGrammar(root, { id, run, content, attempts, device, onSave }) {
  const topic = TOPICS.find((t) => t.id === id);
  if (!topic) {
    root.innerHTML = hubView(content, attempts);
    return null;
  }
  let alive = true;
  let lesson = null;
  let queue = [];
  let results = [];
  let index = 0;
  let slot = null;
  let stop = null;

  function speak(text) {
    stop?.();
    const settings = loadLocal("settings");
    stop = play([{ speaker: "W", text: text.replace(/\*/g, ""), pause: 0 }], castVoices(["W"], synth.getVoices(), { W: settings.voiceW, M: settings.voiceM }), settings.rate || 1);
  }

  function answerView(q, r) {
    if (r) {
      return `${q.kind === "choose" ? choiceList(q, r.index) : ""}
        <p class="feedback" role="status">${verdictText(q, r)}</p>
        <p class="explain">${rich(q.explain_vi)}</p>
        <button type="button" class="primary" data-action="next">${index === queue.length - 1 ? "Xem kết quả" : "Câu tiếp"} <span class="mono key-hint">Enter</span>${arrow}</button>`;
    }
    if (q.kind === "choose") return `${choiceList(q, null)}<p class="answer-hint key-hint mono">Phím A–D hoặc 1–4 để chọn</p>`;
    if (q.kind === "fix" && slot == null) return `<p class="answer-title">Phần nào sai? Bấm vào nó.</p><p class="answer-hint key-hint mono">Phím 1–3 để chọn</p>`;
    const label = q.kind === "type" ? "Gõ chữ còn thiếu" : `Sửa “${escapeHtml(segments(q.prompt).find((s) => s.slot === slot).text)}” thành`;
    return `
      <label class="answer-title" for="gr-input">${label}</label>
      <input id="gr-input" class="drill-input" type="text" lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">
      <button type="button" class="primary" data-action="check">Kiểm tra <span class="mono key-hint">Enter</span>${arrow}</button>`;
  }

  function summaryView() {
    const correct = results.filter((r) => r.correct).length;
    const score = `${correct}/${results.length}`;
    const s = topicStats(attempts)[id];
    const left = LESSON_SIZE - s.done;
    const status = s.mastered ? `Bạn nắm bài này rồi: đúng ${s.correct}/${LESSON_SIZE} câu.` : left ? `Còn ${left} câu chưa làm. Làm đủ ${LESSON_SIZE} câu và đúng từ 10 là nắm.` : `Đang đúng ${s.correct}/${LESSON_SIZE} câu, cần 10 để nắm. Câu sai sẽ ra trước.`;
    return `
      <section class="soon review-done quiz-done" aria-labelledby="done-title">
        <h1 id="done-title" class="word" style="--w:${weightForRate(correct, results.length)};--len:${score.length};--wd:110">${score}</h1>
        <p>${status}</p>
        <ol class="quiz-recap">
          ${results.map((r, i) => `<li class="${r.correct ? "" : "missed"}"><span class="recap-sentence" lang="en">${exerciseHtml(queue[i], r)}</span><span class="mono">${r.correct ? "Đúng" : KIND_VI[queue[i].kind]}</span></li>`).join("")}
        </ol>
        <button type="button" class="primary" data-action="again">Làm 6 câu nữa${arrow}</button>
        <a class="mono link" href="#/grammar/${id}">Đọc lại bài</a>
        <a class="mono link" href="#/grammar">Các chủ điểm</a>
      </section>`;
  }

  function draw() {
    if (!run) {
      root.innerHTML = lessonView(topic, lesson, topicStats(attempts)[id]);
      return;
    }
    const q = queue[index];
    if (!q) {
      root.innerHTML = summaryView();
      return;
    }
    const r = results[index];
    root.innerHTML = `
      <div class="review quiz">
        <div class="review-progress">
          <span class="mono">Câu ${index + 1}/${queue.length} · ${KIND_VI[q.kind]}</span>
          <div class="track" style="--p:${index / queue.length}"><span class="fill"></span></div>
          <a class="mono link" href="#/grammar/${id}">Dừng</a>
        </div>
        <section class="review-stage">
          <h1 class="sr-only">${topic.title}, câu ${index + 1}: ${KIND_VI[q.kind]}</h1>
          <p class="sentence${q.kind === "fix" && !r ? " is-fix" : ""}" lang="en">${exerciseHtml(q, r, slot)}</p>
          ${r || q.kind === "fix" ? `<p class="translation">${escapeHtml(q.translation_vi)}</p>` : ""}
          <p class="readout mono">${q.id} · ${q.level}</p>
        </section>
        <section class="review-answer" aria-live="polite">${answerView(q, r)}</section>
      </div>`;
  }

  function startRun() {
    queue = buildRun(lesson.exercises, attempts);
    results = [];
    index = 0;
    slot = null;
    enter();
  }

  function enter() {
    draw();
    window.scrollTo(0, 0);
    root.querySelector("#gr-input, .choices button, .slot, .primary")?.focus({ preventScroll: true });
  }

  function submit(answer) {
    const q = queue[index];
    const verdict = gradeExercise(q, answer);
    const { id: key, attempt } = grammarAttempt(q, verdict, device);
    attempts[key] = attempt;
    onSave(key, attempt);
    results[index] = { ...answer, correct: verdict.correct, spot: verdict.spot };
    draw();
    const next = root.querySelector('[data-action="next"]');
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  function act(action, value) {
    if (action === "play") return speak(lesson.examples[value].en);
    if (action === "again") {
      startRun();
      return nextQuestion(root);
    }
    const q = queue[index];
    if (!q) return;
    if (action === "next" && results[index]) {
      index += 1;
      slot = null;
      enter();
      return nextQuestion(root);
    }
    if (results[index]) return;
    if (action === "pick" && q.choices?.[value]) submit({ index: value });
    if (action === "slot" && q.kind === "fix") {
      const typed = root.querySelector("#gr-input")?.value || "";
      slot = value;
      draw();
      const input = root.querySelector("#gr-input");
      input.value = typed;
      input.focus({ preventScroll: true });
    }
    if (action === "check") {
      const input = root.querySelector("#gr-input");
      if (!input.value.trim()) return input.focus();
      submit({ index: slot, text: input.value.trim() });
    }
  }

  const onClick = (event) => {
    const target = event.target.closest("[data-action]");
    if (target && lesson) act(target.dataset.action, Number(target.dataset.index));
  };
  const onKey = (event) => {
    const q = queue[index];
    if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing || !q) return;
    const inInput = event.target.id === "gr-input";
    const key = event.key.toUpperCase();
    const choice = /^[1-4]$/.test(key) ? Number(key) - 1 : "ABCD".indexOf(key);
    if (event.key === "Enter" && results[index]) act("next");
    else if (event.key === "Enter" && inInput) act("check");
    else if (!inInput && !results[index] && q.kind === "choose" && choice >= 0) act("pick", choice);
    else if (!inInput && !results[index] && q.kind === "fix" && /^[1-3]$/.test(key)) act("slot", choice);
    else return;
    event.preventDefault();
  };

  root.innerHTML = `<section class="soon"><p role="status">Đang mở bài ${topic.title}…</p></section>`;
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  loadLesson(id).then((data) => {
    if (!alive) return;
    lesson = data;
    if (run) startRun();
    else draw();
  }).catch(() => {
    if (alive) root.innerHTML = `<section class="soon"><p>Chưa tải được bài này. Mở lại app khi có mạng nha.</p></section>`;
  });
  return () => {
    alive = false;
    stop?.();
    root.removeEventListener("click", onClick);
    document.removeEventListener("keydown", onKey);
  };
}
