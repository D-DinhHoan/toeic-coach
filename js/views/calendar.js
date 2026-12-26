import { addDays } from "../srs.js";
import { buildLog, dayInfo, dayStatus, monthSummary } from "../daylog.js";
import { partName } from "../report.js";
import { escapeHtml } from "./reading.js";
import { slide } from "../motion.js";

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const WEEKDAY_VI = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
const STATUS_VI = { met: "đạt", partial: "có học, chưa đạt", missed: "bỏ", open: "hôm nay, chưa đạt", empty: "chưa bắt đầu" };
const FULL = 60;
const arrow = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;

const dmy = (iso) => `${Number(iso.slice(8))}/${Number(iso.slice(5, 7))}`;
const weekday = (iso) => new Date(`${iso}T00:00:00Z`).getUTCDay();
export const weightFor = (activity) => Math.round((200 + Math.min(1, activity / FULL) * 700) / 10) * 10;

function shortLine(d) {
  const parts = [];
  if (d.reviewed) parts.push(`${d.reviewed} thẻ`);
  const answered = Object.values(d.parts).reduce((sum, p) => sum + p.n, 0) + d.graded.n;
  if (answered) parts.push(`${answered} câu`);
  if (d.drilled) parts.push(`${d.drilled} ôn lẻ`);
  if (d.exams.length) parts.push(`${d.exams.length} thi thử`);
  return parts.join(", ");
}

function detailView(log, iso, today) {
  const d = dayInfo(log, iso);
  const status = dayStatus(log, iso, today);
  const rows = [
    ["Ôn thẻ", d.reviewed == null && iso < today ? (d.touched ? "— (chưa ghi)" : "0") : `${d.reviewed || 0} lượt`],
    ["Từ mới", `${d.newWords} từ`],
    ["Ôn lẻ", d.drilled ? `${d.drilled - d.drillMissed}/${d.drilled} đúng` : "0"]
  ];
  for (const [part, p] of Object.entries(d.parts)) rows.push([partName(part), `${p.correct}/${p.n} đúng`]);
  const pending = d.attempts - Object.values(d.parts).reduce((sum, p) => sum + p.n, 0) - d.graded.n;
  if (d.graded.n) rows.push(["Dịch, viết", `${d.graded.n} bài · TB ${(d.graded.sum / d.graded.n).toFixed(1)}`]);
  if (pending) rows.push(["Chờ chấm", `${pending} bài`]);
  for (const x of d.exams) rows.push([`Thi thử: ${escapeHtml(x.title)}`, x.total ? `${x.correct}/${x.total} đúng` : "chờ đáp án"]);
  const missing = status === "open" ? (d.cleared ? "Còn thiếu 1 bài luyện là đạt." : "Còn thẻ chưa ôn hết.") : "";
  return `
    <h3 id="cal-detail-title">${WEEKDAY_VI[weekday(iso)]} ${dmy(iso)} <span class="mono cal-state cal-${status}">${STATUS_VI[status]}</span></h3>
    ${d.activity ? `<ul>${rows.map(([k, v]) => `<li><span>${k}</span><span class="mono">${v}</span></li>`).join("")}</ul>` : `<p>${iso > today ? "Chưa tới ngày này." : "Ngày này không học gì."}</p>`}
    ${missing ? `<p class="cal-missing">${missing}</p>` : ""}`;
}

export function calendarHtml(log, today, month, selected) {
  const start = `${month}-01`;
  const lead = (weekday(start) + 6) % 7;
  const cells = Array.from({ length: lead }, () => `<li class="cal-pad" aria-hidden="true"></li>`);
  for (let iso = start; iso.slice(0, 7) === month; iso = addDays(iso, 1)) {
    const status = dayStatus(log, iso, today);
    const d = dayInfo(log, iso);
    const label = `${WEEKDAY_VI[weekday(iso)]} ${dmy(iso)}: ${STATUS_VI[status]}${shortLine(d) ? `, ${shortLine(d)}` : ""}`;
    const future = iso > today;
    cells.push(`<li><button type="button" class="cal-day cal-${status}${iso === today ? " is-today" : ""}" data-day="${iso}" style="--w:${weightFor(d.activity)}"
      aria-label="${label}" aria-pressed="${iso === selected}" tabindex="${iso === selected ? 0 : -1}"${future ? " disabled" : ""}>${Number(iso.slice(8))}</button></li>`);
  }
  while (cells.length % 7) cells.push(`<li class="cal-pad" aria-hidden="true"></li>`);
  const sum = monthSummary(log, today, Number(month.slice(0, 4)), Number(month.slice(5)));
  const firstMonth = (log.first || today).slice(0, 7);
  const prev = addDays(start, -1).slice(0, 7);
  const next = addDays(`${month}-28`, 7).slice(0, 7);
  return `
    <div class="section-head cal-head">
      <h2 id="cal-title">Tháng ${Number(month.slice(5))}<span class="mono"> · ${month.slice(0, 4)}</span></h2>
      <div class="cal-nav">
        <button type="button" class="cal-step prev" data-month="${prev}" aria-label="Tháng trước"${prev < firstMonth ? " disabled" : ""}>${arrow}</button>
        <button type="button" class="cal-step" data-month="${next}" aria-label="Tháng sau"${next > today.slice(0, 7) ? " disabled" : ""}>${arrow}</button>
      </div>
    </div>
    <p class="mono cal-sum">Đạt <b>${sum.met}</b> · có học ${sum.partial} · bỏ <b>${sum.missed}</b>${sum.counted ? ` / ${sum.counted} ngày` : ""}</p>
    <ol class="cal-week mono" aria-hidden="true">${WEEKDAYS.map((w) => `<li>${w}</li>`).join("")}</ol>
    <ul class="cal-grid" aria-label="Lịch tháng ${Number(month.slice(5))}">${cells.join("")}</ul>
    <p class="mono cal-key"><span class="k-met">Gạch dưới = đạt</span><span class="k-missed">Viền đứt = bỏ</span><span>Số càng đậm, học càng nhiều</span></p>
    <div class="cal-detail" aria-live="polite" aria-labelledby="cal-detail-title">${detailView(log, selected, today)}</div>`;
}

export function wireCalendar(root, { state, today }) {
  const section = root.querySelector(".cal");
  if (!section) return;
  const log = buildLog(state);
  let month = today.slice(0, 7);
  let selected = today;
  const draw = (focus) => {
    section.innerHTML = calendarHtml(log, today, month, selected);
    if (focus) section.querySelector(focus)?.focus({ preventScroll: true });
  };
  const select = (iso) => {
    if (iso > today || iso < `${(log.first || today).slice(0, 7)}-01`) return;
    selected = iso;
    month = iso.slice(0, 7);
    draw(`[data-day="${iso}"]`);
  };
  section.addEventListener("click", (event) => {
    const day = event.target.closest("[data-day]");
    const step = event.target.closest("[data-month]");
    if (day) select(day.dataset.day);
    if (step && !step.disabled) {
      month = step.dataset.month;
      const lastDay = addDays(`${addDays(`${month}-28`, 7).slice(0, 7)}-01`, -1);
      selected = lastDay < today ? lastDay : today;
      const back = step.classList.contains("prev");
      draw(back ? ".cal-step.prev" : ".cal-step:not(.prev)");
      slide(section.querySelectorAll(".cal-grid, .cal-detail"), { x: back ? -24 : 24 });
    }
  });
  section.addEventListener("keydown", (event) => {
    const day = event.target.closest("[data-day]");
    const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!day || !move) return;
    event.preventDefault();
    select(addDays(day.dataset.day, move));
  });
}
