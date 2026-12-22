import { weightForBox, weightForRate } from "../mastery.js";
import { SCORES, weeklyScores, currentScores, partRates, topTags, boxCounts, studyDays, grammarRates, buildReport } from "../report.js";
import { TAG_VI, saveFile } from "./reading.js";
import { examList } from "./exam.js";
import { TOPICS } from "../grammar.js";
import { addDays } from "../srs.js";
import { buildLog, dayStatus, monthSummary, lastMissRun, pace } from "../daylog.js";

const dm = (iso) => `${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`;

const PUSH_ERRORS = {
  denied: "Thông báo đang bị chặn. Vào cài đặt trang web của Chrome, cho phép Thông báo rồi bấm lại.",
  unsupported: "Trình duyệt này không nhận được thông báo đẩy. Trên điện thoại, mở app đã cài từ màn hình chính."
};

function pushBlock(push, note) {
  if (!push?.supported) return "";
  const text = note || (push.on ? "Đang bật trên máy này. 20:00 mà hôm nay chưa đạt thì máy báo." : "20:00 mà hôm nay chưa đạt, máy này sẽ nhận một câu kháy.");
  return `<div class="watch-push">
    <button type="button" class="secondary" data-action="push" aria-pressed="${push.on}">${push.on ? "Tắt nhắc 20:00" : "Bật nhắc 20:00"}</button>
    <p class="answer-hint" role="status">${text}</p></div>`;
}

function watchBlock(state, today, config, push) {
  const log = buildLog(state);
  if (!log.first) {
    return `<section class="watch" aria-labelledby="watch-title">
      <div class="section-head"><h2 id="watch-title">Giám sát</h2><span class="mono">Tháng ${Number(today.slice(5, 7))}</span></div>
      <p class="answer-hint">Chưa có ngày học nào. Bắt đầu ở <a href="#/review">Ôn thẻ</a>.</p>${pushBlock(push)}</section>`;
  }
  const sum = monthSummary(log, today);
  const run = lastMissRun(log, today);
  const rate = pace({ cards: state.cards, first: log.first, today, examDate: config.EXAM_DATE, goal: config.VOCAB_GOAL });
  const strip = Array.from({ length: 28 }, (_, i) => addDays(today, i - 27));
  const counts = { met: 0, partial: 0, missed: 0 };
  const statuses = strip.map((iso) => { const st = dayStatus(log, iso, today); if (st in counts) counts[st] += 1; return st; });
  const paceText = rate.behind > 0 ? `<b>Chậm ${rate.behind} từ</b> so với nhịp` : rate.behind < 0 ? `<b>Nhanh hơn nhịp ${-rate.behind} từ</b>` : "<b>Đúng nhịp</b>";
  const cell = (n, label, cls) => `<li class="${cls}"><span class="watch-n">${n}</span><span class="mono">${label}</span></li>`;
  return `<section class="watch" aria-labelledby="watch-title">
    <div class="section-head"><h2 id="watch-title">Giám sát</h2><span class="mono">Tháng ${Number(today.slice(5, 7))} · ${sum.counted + 1} ngày</span></div>
    <ul class="watch-cells">${cell(sum.met, "Đạt", "w-met")}${cell(sum.partial, "Có học", "w-partial")}${cell(sum.missed, "Bỏ", "w-missed")}</ul>
    <p class="watch-line">${paceText} · đã học ${rate.learned}/${rate.target} từ theo lộ trình. Cần <b>${rate.need} từ mới/ngày</b> để có ${config.VOCAB_GOAL.toLocaleString("vi-VN")} từ trước ${dm(config.EXAM_DATE)}/${config.EXAM_DATE.slice(0, 4)}.</p>
    ${run ? `<p class="watch-line">Đợt bỏ gần nhất: <b>${run.length} ngày</b>${run.length > 1 ? `, ${dm(run.start)}–${dm(run.end)}` : `, ${dm(run.end)}`}${run.endsYesterday ? " (vừa hôm qua)" : ""}.</p>` : ""}
    <ol class="watch-strip" role="img" aria-label="28 ngày gần nhất: đạt ${counts.met}, có học ${counts.partial}, bỏ ${counts.missed}">${statuses.map((st) => `<li class="cal-${st}"></li>`).join("")}</ol>
    <p class="watch-ends mono"><span>${dm(strip[0])}</span><span>28 ngày</span><span>Hôm nay</span></p>
    ${pushBlock(push)}
  </section>`;
}

const W = 240;
const H = 124;
const PAD = { top: 12, right: 50, bottom: 22, left: 22 };
const shortWeek = (iso) => (iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "Gốc");
const fmt = (n) => Number(n).toFixed(1);

function scoreChart([key, label], weeks, baseline) {
  const x = (i) => PAD.left + (weeks.length === 1 ? 0 : (i / (weeks.length - 1)) * (W - PAD.left - PAD.right));
  const y = (v) => PAD.top + (1 - v / 10) * (H - PAD.top - PAD.bottom);
  const last = weeks.at(-1);
  const delta = Math.round((last[key] - baseline[key]) * 10) / 10;
  const grid = [0, 5, 10].map((v) => `<line class="grid" x1="${PAD.left}" x2="${W - PAD.right}" y1="${y(v)}" y2="${y(v)}"/><text class="axis" x="${PAD.left - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("");
  const points = weeks.map((w, i) => `${x(i)},${y(w[key])}`).join(" ");
  const dots = weeks.map((w, i) => `
    <g class="pt${i === weeks.length - 1 ? " is-now" : ""}" tabindex="0" role="img" aria-label="${w.week ? `Tuần từ ${shortWeek(w.week)}` : "Điểm gốc"}: ${label} ${fmt(w[key])}" data-text="${w.week ? `Tuần từ ${shortWeek(w.week)} · ${fmt(w[key])} · ${w.n} bài` : `Gốc · ${fmt(w[key])}`}">
      <rect class="hit" x="${x(i) - 14}" y="${PAD.top}" width="28" height="${H - PAD.top - PAD.bottom}"/>
      <circle cx="${x(i)}" cy="${y(w[key])}" r="4"/>
    </g>`).join("");
  return `
    <figure class="chart" data-key="${key}">
      <figcaption>
        <span class="chart-label">${label}</span>
        <span class="chart-value mono">${fmt(last[key])}</span>
        <span class="chart-note mono" aria-live="polite">${delta > 0 ? `<b>+${fmt(delta)}</b> so với gốc` : delta < 0 ? `${fmt(delta)} so với gốc` : "bằng gốc"}</span>
      </figcaption>
      <svg viewBox="0 0 ${W} ${H}" role="group" aria-label="${label} theo tuần">
        ${grid}
        <line class="ref" x1="${PAD.left}" x2="${W - PAD.right}" y1="${y(baseline[key])}" y2="${y(baseline[key])}"/>
        <text class="ref-label" x="${W - PAD.right + 6}" y="${y(baseline[key]) + 4}">Gốc ${fmt(baseline[key])}</text>
        ${weeks.length > 1 ? `<polyline class="series" points="${points}"/>` : ""}
        ${dots}
        <text class="axis" x="${x(0)}" y="${H - 4}" text-anchor="start">Gốc</text>
        ${weeks.length > 1 ? `<text class="axis" x="${x(weeks.length - 1)}" y="${H - 4}" text-anchor="end">${shortWeek(last.week)}</text>` : ""}
      </svg>
    </figure>`;
}

function scoreTable(weeks) {
  return `
    <details class="chart-table">
      <summary class="mono">Bảng số liệu</summary>
      <table>
        <thead><tr><th>Tuần</th>${SCORES.map(([, l]) => `<th>${l}</th>`).join("")}<th>Bài</th></tr></thead>
        <tbody>${weeks.map((w) => `<tr><td>${w.week ? `từ ${shortWeek(w.week)}` : "Gốc"}</td>${SCORES.map(([k]) => `<td>${fmt(w[k])}</td>`).join("")}<td>${w.n || "–"}</td></tr>`).join("")}</tbody>
      </table>
    </details>`;
}

export function mountProgress(root, { content, state, today, config, account, push, onPush }) {
  const baseline = state.baseline || config.BASELINE;
  const weeks = weeklyScores(state.attempts, baseline);
  const boxes = boxCounts(state.cards);
  const days = Math.max(account.days || 0, studyDays(state.attempts, state.cards));
  const now = currentScores(state.attempts);
  const tags = topTags(state.attempts, content);
  const parts = partRates(state.attempts);
  const lessons = grammarRates(state.attempts);
  const masteredWeight = weightForRate(boxes.mastered, config.VOCAB_GOAL);
  const count = String(boxes.mastered);

  root.innerHTML = `
    <div class="progress">
      <div class="progress-main">
      ${watchBlock(state, today, config, push)}
      <section class="progress-hero" aria-labelledby="mastered">
        <h1 id="mastered" class="word" style="--w:${masteredWeight};--len:${Math.max(count.length, 2)};--wd:100"><span class="sr-only">Đã thuộc </span>${count}</h1>
        <p class="readout mono">/ ${config.VOCAB_GOAL.toLocaleString("vi-VN")} từ đã thuộc (hộp ≥ 3) · ${days} ngày học · wght <b>${masteredWeight}</b></p>
        <div class="track" style="--p:${Math.min(1, boxes.mastered / config.VOCAB_GOAL)}"><span class="fill"></span></div>
        <ol class="boxes" aria-label="Số từ theo hộp">
          ${boxes.counts.map((n, box) => `<li><span class="box-n" style="--w:${weightForBox(box)}">${n}</span><span class="mono">Hộp ${box}</span></li>`).join("")}
        </ol>
      </section>
      <section class="progress-scores" aria-labelledby="scores-title">
        <div class="section-head"><h2 id="scores-title">Điểm theo tuần</h2><span class="mono">${now ? `TB ${now.n} bài dịch gần nhất` : "Chưa có bài dịch được chấm"}</span></div>
        <div class="charts">${SCORES.map((pair) => scoreChart(pair, weeks, baseline)).join("")}</div>
        <p class="chart-readout mono" aria-live="polite">${weeks.length > 1 ? "Chạm hoặc rê vào một điểm để xem số của tuần đó." : "Điểm theo tuần lấy từ bài dịch AI chấm trên laptop. Dịch vài câu là đường điểm bắt đầu chạy."}</p>
        ${scoreTable(weeks)}
      </section>
      </div>
      <aside class="progress-side">
      <section class="progress-parts" aria-labelledby="parts-title">
        <div class="section-head"><h2 id="parts-title">Tỉ lệ đúng theo Part</h2><span class="mono">Tất cả lần làm</span></div>
        <ul class="rates">
          ${parts.map((p) => `
            <li>
              <span class="rate-name">${p.title}<span class="mono">${p.section === "reading" ? "Reading" : "Listening"}</span></span>
              <span class="rate-value mono">${p.rate == null ? "–" : `${p.rate}%`}</span>
              <div class="track" style="--p:${(p.rate || 0) / 100}"><span class="fill"></span></div>
              <span class="mono rate-note">${p.answered ? `${p.correct}/${p.answered} câu đúng` : "Chưa làm"}</span>
            </li>`).join("")}
        </ul>
      </section>
      <section class="progress-grammar" aria-labelledby="grammar-title">
        <div class="section-head"><h2 id="grammar-title">Ngữ pháp</h2><span class="mono">Nắm ${lessons.filter((t) => t.mastered).length}/${TOPICS.length}</span></div>
        ${lessons.length ? `<ul class="tag-list">${lessons.map((t) => `<li><a href="#/grammar/${t.id}">${t.title}</a><span class="mono">${t.correct}/${t.done} đúng${t.mastered ? " · nắm" : ""}</span></li>`).join("")}</ul>`
          : `<p class="answer-hint">Chưa làm câu nào. Bắt đầu ở <a href="#/grammar">Ngữ pháp</a>.</p>`}
      </section>
      <section class="progress-exams" aria-labelledby="exams-title">
        <div class="section-head"><h2 id="exams-title">Thi thử</h2></div>
        ${Object.keys(state.exams || {}).length ? examList(state.exams) : `<p class="answer-hint">Chưa thi thử lần nào.</p>`}
        <a class="secondary" href="#/exam">Mở phiếu trả lời<svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
      </section>
      <section class="progress-tags" aria-labelledby="tags-title">
        <div class="section-head"><h2 id="tags-title">Lỗi hay mắc</h2><span class="mono">Top 5</span></div>
        ${tags.length ? `<ol class="tag-list">${tags.map((t) => `<li><span>${TAG_VI[t.tag] || t.tag}</span><span class="mono">${t.count} lần</span></li>`).join("")}</ol>`
          : `<p class="answer-hint">Chưa có lỗi nào được ghi lại.</p>`}
        <button type="button" class="primary" data-action="export">Xuất báo cáo <span class="mono">.md</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
        <p class="answer-hint">Tải file Markdown về máy rồi gửi cho Claude, Claude sẽ soạn bài tiếp theo nhắm vào các lỗi ở trên.</p>
      </section>
      </aside>
    </div>`;

  const readout = root.querySelector(".chart-readout");
  const show = (event) => {
    const pt = event.target.closest?.(".pt");
    if (!pt) return;
    readout.textContent = `${pt.closest(".chart").querySelector(".chart-label").textContent} · ${pt.dataset.text}`;
    root.querySelectorAll(".pt.is-active").forEach((p) => p.classList.remove("is-active"));
    pt.classList.add("is-active");
  };
  const onClick = async (event) => {
    const toggle = event.target.closest('[data-action="push"]');
    if (toggle) {
      toggle.disabled = true;
      toggle.nextElementSibling.textContent = push.on ? "Đang tắt…" : "Đang bật…";
      let note = "";
      try {
        push.on = await onPush(!push.on);
      } catch (error) {
        note = PUSH_ERRORS[error.message] || "Chưa bật được, có thể do mất mạng. Thử lại khi có mạng nha.";
      }
      root.querySelector(".watch-push").outerHTML = pushBlock(push, note);
      root.querySelector('[data-action="push"]')?.focus({ preventScroll: true });
      return;
    }
    if (!event.target.closest('[data-action="export"]')) return;
    const md = buildReport({ attempts: state.attempts, cards: state.cards, content, baseline, goal: config.VOCAB_GOAL, today, days, tagNames: TAG_VI });
    saveFile(`bao-cao-toeic-${today}.md`, md);
  };
  root.addEventListener("pointerover", show);
  root.addEventListener("focusin", show);
  root.addEventListener("click", onClick);
  return () => {
    root.removeEventListener("pointerover", show);
    root.removeEventListener("focusin", show);
    root.removeEventListener("click", onClick);
  };
}
