import { RANGES, MINUTES, LISTENING, CAUSES, newDraft, submitDraft, setAt, answered, parseKey, missing, grade, isFixed, previous, weakSpots, examReport, byNewest, partOf, partTitle, choicesFor, causesFor } from "../exam.js";
import { tagIndex } from "../quick.js";
import { loadLocal, saveLocal, clearLocal, todayIso } from "../state.js";
import { weightForRate } from "../mastery.js";
import { escapeHtml, arrow, saveFile, TAG_VI } from "./reading.js";

const TAG_HINT = {
  voice: "is sent / sends", "disguised-opener": "Had we known… · Given…", conditional: "If · Unless · Provided that", causative: "have it done · let him go",
  polysemy: "board, meet, decline", vocab: "4 từ khác nghĩa nhau", scope: "by / until · much / very", structure: "từ loại, giới từ, liên từ, thì",
  insert: "Chọn cả câu để chèn", detail: "What is included?", inference: "What is suggested?", purpose: "Why was it written?",
  wh: "Who, When, Where…", yesno: "Do you…? Is it…?", request: "Could you…? Why don't we…?", statement: "Câu kể, không phải câu hỏi", choice: "A or B?",
  gist: "What are they discussing?", next: "What will he do next?", implied: "What does she mean?"
};
const PRESETS = [["Cả đề", Object.keys(RANGES)], ["Listening", LISTENING], ["Reading", ["part5", "part6", "part7"]]];
const WARN = [10, 1];

const dmy = (ts) => new Date(ts).toLocaleDateString("vi-VN", { day: "numeric", month: "numeric" });
const minutesText = (ms) => `${Math.max(1, Math.round(ms / 60000))} phút`;
const partsText = (numbers) => [...new Set(numbers.map(partOf))].map((p) => p.slice(-1)).join(", ");

export function clock(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const two = (n) => String(n).padStart(2, "0");
  return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ""}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
}

export function examList(exams) {
  return `<ol class="tag-list exam-list">${byNewest(exams).map(([id, x]) => {
    const g = x.key && grade(x);
    return `<li><a href="#/exam/${id}"><span>${escapeHtml(x.title)}</span><span class="mono">${dmy(x.submittedAt)} · ${g ? `<b>${g.correct}/${g.total}</b>` : "chờ đáp án"}</span></a></li>`;
  }).join("")}</ol>`;
}

function rowsHtml(numbers, values) {
  const cells = numbers.map((n, i) => ({ n, i, part: partOf(n) }));
  return [...new Set(cells.map((c) => c.part))].map((part) => ({ part, list: cells.filter((c) => c.part === part) })).map(({ part, list }) => `
    <section class="bubbles" aria-labelledby="b-${part}">
      <div class="section-head"><h2 id="b-${part}">${partTitle(part)}</h2><span class="mono">Câu ${list[0].n}–${list.at(-1).n}</span></div>
      <ol>${list.map(({ n, i }) => `
        <li class="bubble" data-i="${i}" role="group" aria-label="Câu ${n}"><span class="mono">${n}</span>${choicesFor(n).map((l) =>
          `<button type="button" data-letter="${l}" aria-pressed="${values[i] === l}" tabindex="-1">${l}</button>`).join("")}</li>`).join("")}</ol>
    </section>`).join("");
}

function wireGrid(root, numbers, read, write) {
  const rows = [...root.querySelectorAll(".bubble")];
  let cur = Math.max(0, read().indexOf("-"));
  const paint = (i) => rows[i].querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.letter === read()[i])));
  const go = (i, focus) => {
    rows[cur].classList.remove("is-current");
    rows[cur].querySelector('[tabindex="0"]')?.setAttribute("tabindex", "-1");
    cur = Math.max(0, Math.min(rows.length - 1, i));
    rows[cur].classList.add("is-current");
    const target = rows[cur].querySelector('[aria-pressed="true"]') || rows[cur].querySelector("button");
    target.tabIndex = 0;
    if (focus) target.focus({ preventScroll: true });
    if (focus) rows[cur].scrollIntoView({ block: "nearest" });
  };
  const put = (i, letter) => { write(i, letter); paint(i); };
  const onClick = (event) => {
    const button = event.target.closest(".bubble button");
    if (!button) return;
    const i = Number(button.closest(".bubble").dataset.i);
    const same = read()[i] === button.dataset.letter;
    put(i, same ? "-" : button.dataset.letter);
    go(same ? i : i + 1);
  };
  const onKey = (event) => {
    if (event.target.closest?.("input, textarea, summary") || event.metaKey || event.ctrlKey || event.altKey) return;
    const letter = event.key.toUpperCase();
    const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (choicesFor(numbers[cur]).includes(letter)) { put(cur, letter); go(cur + 1, true); }
    else if (move) go(cur + move, true);
    else if (event.key === "Backspace") put(cur, "-");
    else return;
    event.preventDefault();
  };
  root.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  go(cur);
  return { repaint: () => rows.forEach((_, i) => paint(i)), stop: () => { root.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey); } };
}

export function mountExam(root, { id, exams, content, device, demo, onSave }) {
  const draftKind = demo ? "exam-draft-demo" : "exam-draft";
  const open = (path) => { location.hash = `#/exam${path}`; };
  let draft = loadLocal(draftKind);
  if (!draft.id) draft = null;
  let stop = () => {};

  function submit() {
    const { id: draftId } = draft;
    stop();
    onSave(draftId, submitDraft(draft, device));
    clearLocal(draftKind);
    draft = null;
    open(`/${draftId}`);
  }

  function hub() {
    const past = byNewest(exams);
    const last = past.map(([, x]) => x).find((x) => x.key);
    const lastGrade = last && grade(last);
    root.innerHTML = `
      <section class="soon exam-hub" aria-labelledby="exam-title">
        <h1 id="exam-title" class="word" style="--w:${weightForRate(lastGrade?.correct, lastGrade?.total)};--len:7;--wd:100">Thi thử</h1>
        ${draft ? `
          <p>Phiếu <b>${escapeHtml(draft.title)}</b> đang làm dở, đã chọn ${answered(draft.answers)}/${draft.numbers.length} câu. Đồng hồ vẫn chạy, còn ${clock(draft.endsAt - Date.now())}.</p>
          <a class="primary" href="#/exam/run">Làm tiếp${arrow}</a>` : `
          <p>Mở đề Prep hoặc sách ở bên cạnh. App giữ giờ và phiếu trả lời, xong thì chấm và chỉ ra phần cần luyện.</p>
          <form class="exam-form">
            <label class="mono field-label" for="exam-name">Tên đề</label>
            <input id="exam-name" class="drill-input" name="title" maxlength="60" value="Đề ngày ${dmy(Date.now())}" autocomplete="off">
            <fieldset><legend class="mono field-label">Làm phần nào</legend>
              <div class="speed">${PRESETS.map(([name], i) => `<button type="button" data-preset="${i}" aria-pressed="${i === 0}">${name}</button>`).join("")}</div>
              <div class="part-picks">${Object.keys(RANGES).map((p) => `<label><input type="checkbox" name="part" value="${p}" checked><span class="pick-n" aria-hidden="true">${p.slice(-1)}</span><span class="sr-only">${partTitle(p)}</span><span class="mono">${RANGES[p][1] - RANGES[p][0] + 1} câu</span></label>`).join("")}</div>
            </fieldset>
            <label class="mono field-label" for="exam-minutes">Số phút</label>
            <input id="exam-minutes" class="drill-input exam-minutes" name="minutes" type="number" inputmode="numeric" min="1" max="300" required value="120">
            <button type="submit" class="primary">Bắt đầu tính giờ <span class="mono" data-count>200 câu</span>${arrow}</button>
            <p class="answer-hint" role="status" data-form-note>Bấm là đồng hồ chạy, không tạm dừng được.</p>
          </form>`}
        ${past.length ? `<div class="exam-past"><div class="section-head"><h2>Các lần thi</h2><span class="mono">${past.length} lần</span></div>${examList(exams)}</div>` : ""}
      </section>`;
    const form = root.querySelector("form");
    if (!form) return;
    const picked = () => [...form.querySelectorAll('[name="part"]:checked')].map((box) => box.value);
    const sync = () => {
      const parts = picked();
      form.minutes.value = parts.reduce((sum, p) => sum + MINUTES[p], 0) || "";
      form.querySelector("[data-count]").textContent = `${parts.reduce((sum, p) => sum + RANGES[p][1] - RANGES[p][0] + 1, 0)} câu`;
      form.querySelectorAll("[data-preset]").forEach((b, i) => b.setAttribute("aria-pressed", String(String(PRESETS[i][1]) === String(parts))));
    };
    form.addEventListener("click", (event) => {
      const preset = event.target.closest("[data-preset]");
      if (!preset) return;
      form.querySelectorAll('[name="part"]').forEach((box) => { box.checked = PRESETS[preset.dataset.preset][1].includes(box.value); });
      sync();
    });
    form.addEventListener("change", (event) => { if (event.target.name === "part") sync(); });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!picked().length) {
        form.querySelector("[data-form-note]").textContent = "Chọn ít nhất một Part rồi bắt đầu nha.";
        return;
      }
      saveLocal(draftKind, newDraft({ title: form.title.value.trim() || `Đề ngày ${dmy(Date.now())}`, parts: picked(), minutes: Number(form.minutes.value) }));
      open("/run");
    });
  }

  function run() {
    const total = draft.numbers.length;
    root.innerHTML = `
      <section class="exam-run" aria-labelledby="run-title">
        <h1 id="run-title" class="sr-only">${escapeHtml(draft.title)}</h1>
        <div class="exam-bar">
          <span class="exam-clock" role="timer" aria-label="Thời gian còn lại"></span>
          <span class="mono exam-count"></span>
          <button type="button" class="primary" data-act="submit">Nộp bài</button>
          <div class="track"><span class="fill"></span></div>
          <p class="sr-only" role="status"></p>
        </div>
        <p class="answer-hint key-hint mono exam-keys">Phím A–D để chọn, mũi tên để chuyển câu, Backspace để xóa</p>
        ${rowsHtml(draft.numbers, draft.answers)}
        <button type="button" class="link" data-act="drop">Bỏ bài này</button>
      </section>`;
    const time = root.querySelector(".exam-clock");
    const send = root.querySelector('[data-act="submit"]');
    const drop = root.querySelector('[data-act="drop"]');
    const count = () => {
      const n = answered(draft.answers);
      root.querySelector(".exam-count").textContent = `${n}/${total}`;
      root.querySelector(".exam-bar .track").style.setProperty("--p", n / total);
      send.textContent = "Nộp bài";
      delete send.dataset.sure;
    };
    const grid = wireGrid(root, draft.numbers, () => draft.answers, (i, letter) => {
      draft.answers = setAt(draft.answers, i, letter);
      saveLocal(draftKind, draft);
      count();
    });
    let warned = WARN.filter((m) => draft.endsAt - Date.now() <= m * 60000).length;
    const tick = () => {
      const left = draft.endsAt - Date.now();
      if (left <= 0) return submit();
      time.textContent = clock(left);
      if (warned < WARN.length && left <= WARN[warned] * 60000) {
        root.querySelector('.exam-bar [role="status"]').textContent = `Còn ${WARN[warned]} phút`;
        time.classList.add("is-late");
        warned += 1;
      }
    };
    if (warned) time.classList.add("is-late");
    const onClick = (event) => {
      const act = event.target.closest("[data-act]")?.dataset.act;
      const blank = total - answered(draft.answers);
      if (act === "submit" && blank && !send.dataset.sure) {
        send.textContent = `Còn trống ${blank} câu. Nộp luôn?`;
        send.dataset.sure = "1";
      } else if (act === "submit") submit();
      if (act === "drop" && !drop.dataset.sure) {
        drop.textContent = "Bấm lần nữa để xóa phiếu này";
        drop.dataset.sure = "1";
      } else if (act === "drop") {
        clearLocal(draftKind);
        open("");
      }
    };
    root.addEventListener("click", onClick);
    const timer = setInterval(tick, 1000);
    stop = () => { clearInterval(timer); grid.stop(); root.removeEventListener("click", onClick); };
    count();
    tick();
  }

  function keyEntry(exam) {
    const saved = loadLocal("exam-key");
    let key = saved.id === id ? saved.key : exam.key || "-".repeat(exam.numbers.length);
    root.innerHTML = `
      <section class="exam-run exam-key" aria-labelledby="key-title">
        <h1 id="key-title" class="answer-title">Đáp án đúng của ${escapeHtml(exam.title)}</h1>
        <p class="answer-hint">Bạn đã chọn ${answered(exam.answers)}/${exam.numbers.length} câu trong ${minutesText(exam.submittedAt - exam.startedAt)}. Dán đáp án vào đây, hoặc bấm từng câu ở dưới.</p>
        <label class="mono field-label" for="key-text">Dán đáp án</label>
        <textarea id="key-text" class="tr-input" spellcheck="false" autocomplete="off" placeholder="ABDC BCAD… hoặc 101. A 102. C …"></textarea>
        <p class="answer-hint" role="status" data-key-note></p>
        <div class="exam-actions"><button type="button" class="primary" data-act="grade"></button><a class="mono link" href="#/exam">Để sau</a></div>
        ${rowsHtml(exam.numbers, key)}
      </section>`;
    const note = root.querySelector("[data-key-note]");
    const go = root.querySelector('[data-act="grade"]');
    const status = (extra = 0) => {
      const gaps = missing(exam, key);
      const have = key.length - gaps.length;
      note.textContent = extra ? `Dư ${extra} đáp án so với ${key.length} câu. Kiểm tra lại phần vừa dán.`
        : !have ? "Chưa có đáp án nào."
        : gaps.length ? `Có ${have}/${key.length} đáp án. Thiếu câu ${gaps.slice(0, 12).join(", ")}${gaps.length > 12 ? "…" : ""}.` : `Đủ ${key.length} đáp án.`;
      go.disabled = !have || extra > 0;
      go.innerHTML = `${gaps.length && have ? `Chấm ${have} câu, bỏ ${gaps.length} câu thiếu` : "Chấm bài"}${arrow}`;
      saveLocal("exam-key", { id, key });
    };
    const grid = wireGrid(root, exam.numbers, () => key, (i, letter) => { key = setAt(key, i, letter); status(); });
    const box = root.querySelector("textarea");
    box.addEventListener("input", () => {
      const parsed = parseKey(box.value, exam.numbers);
      key = parsed.key;
      grid.repaint();
      status(parsed.extra);
    });
    const onClick = (event) => {
      if (!event.target.closest('[data-act="grade"]')) return;
      stop();
      onSave(id, { ...exam, key });
      clearLocal("exam-key");
      result(exams[id]);
      window.scrollTo(0, 0);
    };
    root.addEventListener("click", onClick);
    stop = () => { grid.stop(); root.removeEventListener("click", onClick); };
    status();
  }

  function result(exam) {
    const index = tagIndex(content);
    const tagsOf = (part) => Object.keys(TAG_HINT).filter((tag) => Object.values(index).some((q) => q.part === part && q.tags.includes(tag)));
    const g = grade(exam);
    const before = previous(exams, id);
    const score = `${g.correct}/${g.total}`;
    const diff = before && g.correct - before.correct;
    let at = Math.max(0, g.wrong.findIndex((w) => !isFixed(exam, w)));

    const spotText = (s) => ({
      tag: () => `<b>${TAG_VI[s.tag]}</b><span>Sai ${s.wrong} câu, nhiều nhất ở ${partTitle(s.part)}.</span>`,
      cause: () => `<b>${CAUSES[s.cause]}</b><span>Lý do của ${s.wrong} câu sai.</span>`,
      part: () => `<b>${partTitle(s.part)}</b><span>Mới đúng ${s.total - s.wrong}/${s.total} câu.</span>`
    })[s.kind]();
    const weakHtml = () => {
      const spots = weakSpots(exam, g);
      const byPart = spots[0]?.kind === "part";
      return `<div class="section-head"><h2 id="weak-title">Cần củng cố</h2></div>
        ${spots.length ? `<ol class="weak-list">${spots.map((s) => `<li>${s.href ? `<a href="${s.href}">${spotText(s)}${arrow}</a>` : `<div>${spotText(s)}</div>`}</li>`).join("")}</ol>` : `<p class="answer-hint">Chưa thấy phần nào yếu rõ.</p>`}
        ${byPart && g.wrong.length ? `<p class="answer-hint">Mới biết theo Part. Chữa câu sai ở dưới để biết đúng dạng câu cần luyện.</p>` : ""}`;
    };
    const fixHtml = () => {
      if (!g.wrong.length) return "";
      const w = g.wrong[at];
      const mine = exam.review?.[w.n] || {};
      const done = g.wrong.filter((x) => isFixed(exam, x)).length;
      const chips = (name, list) => `<div class="chips" role="group" aria-label="${name}">${list.map(([value, label, hint]) => `<button type="button" data-${name === "Vì sao sai" ? "cause" : "tag"}="${value}" aria-pressed="${(name === "Vì sao sai" ? mine.cause : mine.tag) === value}"><span>${label}</span>${hint ? `<small lang="en">${hint}</small>` : ""}</button>`).join("")}</div>`;
      return `<div class="section-head"><h2 id="fix-title">Chữa câu sai</h2><span class="mono">${done}/${g.wrong.length} đã chữa</span></div>
        <p class="answer-hint">${done === g.wrong.length ? "Chữa xong hết rồi. Phần cần củng cố ở trên đã tính theo dạng câu." : "Mở lời giải ở bên cạnh, xem vì sao sai rồi bấm."}</p>
        <div class="fix-strip">${g.wrong.map((x, i) => `<button type="button" data-at="${i}" class="${isFixed(exam, x) ? "is-fixed" : ""}" aria-current="${i === at}" aria-label="Câu ${x.n}${isFixed(exam, x) ? ", đã chữa" : ""}">${x.n}</button>`).join("")}</div>
        <div class="fix-card">
          <p class="fix-answer"><span class="fix-n">Câu ${w.n}, ${partTitle(w.part)}</span><s aria-label="Bạn chọn ${w.picked}">${w.picked}</s><b aria-label="Đáp án ${w.answer}">${w.answer}</b></p>
          <p class="mono field-label">Vì sao sai</p>
          ${chips("Vì sao sai", causesFor(w.part).map((c) => [c, CAUSES[c]]))}
          ${w.part === "part1" ? "" : `<p class="mono field-label">Dạng câu</p>${chips("Dạng câu", [...tagsOf(w.part).map((t) => [t, TAG_VI[t], TAG_HINT[t]]), ["unknown", "Không rõ"]])}`}
        </div>`;
    };
    root.innerHTML = `
      <div class="progress exam-result">
        <div class="progress-main">
          <section aria-labelledby="exam-score">
            <h1 id="exam-score" class="word" style="--w:${weightForRate(g.correct, g.total)};--len:${score.length};--wd:100">${score}</h1>
            <p class="readout mono">${escapeHtml(exam.title)} · ${dmy(exam.submittedAt)} · ${minutesText(exam.submittedAt - exam.startedAt)}${g.blank ? ` · bỏ trống ${g.blank}` : ""}</p>
            ${before ? `<p class="watch-line">${diff > 0 ? `<b>Hơn lần trước ${diff} câu.</b>` : diff < 0 ? `<b>Kém lần trước ${-diff} câu.</b>` : "<b>Bằng lần trước.</b>"} Lần đó đúng ${before.correct}/${before.total}.</p>` : ""}
          </section>
          <section class="exam-weak" aria-labelledby="weak-title">${weakHtml()}</section>
          ${g.wrong.length ? `<section class="exam-fix" aria-labelledby="fix-title">${fixHtml()}</section>` : ""}
        </div>
        <aside class="progress-side">
          <section aria-labelledby="rates-title">
            <div class="section-head"><h2 id="rates-title">Theo Part</h2><span class="mono">${[["L", g.listening], ["R", g.reading]].filter(([, s]) => s.total).map(([k, s]) => `${k} ${s.correct}/${s.total}`).join(" · ")}</span></div>
            <ul class="rates">${g.parts.map((p) => `<li><span class="rate-name">${partTitle(p.part)}</span><span class="rate-value mono">${Math.round((p.correct / p.total) * 100)}%</span>
              <div class="track" style="--p:${p.correct / p.total}"><span class="fill"></span></div><span class="mono rate-note">${p.correct}/${p.total} câu đúng${p.blank ? ` · trống ${p.blank}` : ""}</span></li>`).join("")}</ul>
          </section>
          <section class="progress-tags">
            <label class="mono field-label" for="exam-words">Từ chưa biết, cách nhau bằng dấu phẩy</label>
            <textarea id="exam-words" class="tr-input" spellcheck="false" lang="en">${escapeHtml((exam.words || []).join(", "))}</textarea>
            <button type="button" class="primary" data-act="report">Tải báo cáo <span class="mono">.md</span>${arrow}</button>
            <p class="answer-hint">Gửi file này cho Claude, kèm ảnh chụp câu sai nếu muốn giải thích kỹ.</p>
            <button type="button" class="link" data-act="rekey">Sửa đáp án</button>
            <a class="mono link" href="#/exam">Về Thi thử</a>
          </section>
        </aside>
      </div>`;

    const save = (patch) => { exam = { ...exam, ...patch }; onSave(id, exam); };
    const box = root.querySelector("#exam-words");
    box.addEventListener("change", () => save({ words: [...new Set(box.value.split(/[,;\n]/).map((w) => w.trim()).filter(Boolean))] }));
    const onClick = (event) => {
      const target = event.target.closest("button");
      if (!target) return;
      const { cause, tag, at: jump, act } = target.dataset;
      if (act === "report") saveFile(`thi-thu-${todayIso(new Date(exam.submittedAt))}.md`, examReport(exam, { day: todayIso(new Date(exam.submittedAt)), tagNames: TAG_VI }));
      if (act === "rekey") { stop(); keyEntry(exam); window.scrollTo(0, 0); }
      if (!cause && !tag && !jump) return;
      if (jump) at = Number(jump);
      else {
        const w = g.wrong[at];
        const was = isFixed(exam, w);
        save({ review: { ...exam.review, [w.n]: { ...exam.review?.[w.n], ...(cause ? { cause } : { tag }) } } });
        const next = g.wrong.findIndex((x, i) => i > at && !isFixed(exam, x));
        if (!was && isFixed(exam, w) && next > 0) at = next;
        root.querySelector(".exam-weak").innerHTML = weakHtml();
      }
      const again = cause ? `[data-cause="${cause}"]` : tag ? `[data-tag="${tag}"]` : `[data-at="${at}"]`;
      root.querySelector(".exam-fix").innerHTML = fixHtml();
      const strip = root.querySelector(".fix-strip");
      strip.scrollTop = strip.querySelector('[aria-current="true"]').offsetTop - strip.offsetTop - 46;
      root.querySelector(again)?.focus({ preventScroll: true });
    };
    root.addEventListener("click", onClick);
    stop = () => root.removeEventListener("click", onClick);
  }

  if (draft && draft.endsAt <= Date.now()) submit();
  else if (id === "run" && draft) run();
  else if (id && exams[id]) (exams[id].key ? result : keyEntry)(exams[id]);
  else hub();
  return () => stop();
}
