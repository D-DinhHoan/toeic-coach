import { weightForBox, progressForBox, widthForWord } from "../mastery.js";
import { buildSession } from "../srs.js";
import { translateStats } from "../practice.js";
import { pickNext, LESSONS } from "../quick.js";
import { suggestTopic } from "../grammar.js";
import { currentScores } from "../report.js";
import { TAG_VI } from "./reading.js";
import { buildLog } from "../daylog.js";
import { nudgeFor } from "../jabs.js";
import { pickHook } from "../hooks.js";
import { calendarHtml } from "./calendar.js";

const SCORE_LABELS = [["vocab", "Từ vựng"], ["grammar", "Ngữ pháp"], ["context", "Ứng biến"]];

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);

function heroLine(entry) {
  if (entry.kind === "grammar") return `Cấu trúc: <b>${escapeHtml(entry.meaning_vi)}</b>.`;
  const office = `Nghĩa công sở: <b>${escapeHtml(entry.office_vi)}</b>.`;
  return entry.common_vi ? `${office} Không phải <s>${escapeHtml(entry.common_vi)}</s> nha.` : office;
}

function scoreRow([key, label], scores, baseline) {
  const value = scores[key];
  const delta = Math.round((value - baseline[key]) * 10) / 10;
  const deltaText = delta > 0 ? `<span class="up">+${delta.toFixed(1)}</span> so với lúc đầu` : delta < 0 ? `${delta.toFixed(1)} so với lúc đầu` : "bằng lúc đầu";
  return `
    <div class="score">
      <span class="label">${label}</span>
      <span class="value">${value.toFixed(1)}</span>
      <div class="track" style="--p:${value / 10}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="10" aria-valuenow="${value}">
        <span class="fill"></span><span class="tick" style="--b:${baseline[key] / 10}"></span><span class="knob"></span>
      </div>
      <span class="note mono">Gốc ${baseline[key].toFixed(1)} · ${deltaText}</span>
    </div>`;
}

function pendingBlock(count) {
  if (!count) {
    return `<div class="pending empty"><strong>Không có bài nào chờ chấm</strong><p>Bài dịch làm trên điện thoại sẽ nằm đây cho tới khi laptop chấm xong.</p></div>`;
  }
  return `<a class="pending" href="#/reading/queue"><strong>${count} bài dịch chờ chấm</strong><p>Bấm vào để xem lại và chấm hết. Chấm cần laptop có Ollama.</p></a>`;
}

function accountBlock(account) {
  if (account.status === "local") {
    return `<p class="mono account-line">Chưa nối Firebase · tiến độ chỉ lưu tạm trên máy này</p>`;
  }
  if (account.status === "loading") {
    return `<p class="mono account-line">Đang kiểm tra đăng nhập…</p>`;
  }
  if (account.status === "signed-out") {
    return `
      <div class="account-card">
        <strong>Đăng nhập để giữ tiến độ</strong>
        <p>Học trên điện thoại hay laptop đều chung một tiến độ, kể cả lúc không có mạng.</p>
        <button class="secondary" type="button" data-action="sign-in">Đăng nhập với Google<svg aria-hidden="true"><use href="#i-arrow"/></svg></button>
        ${account.error ? `<p class="account-error" role="alert">${escapeHtml(account.error)}</p>` : ""}
      </div>`;
  }
  const sync = account.online ? "Đã đồng bộ" : "Đang offline · có mạng sẽ tự đồng bộ";
  return `
    <p class="mono account-line"><span>${sync} · ${escapeHtml(account.name)} · ${account.days} ngày học</span>
      <button class="link" type="button" data-action="sign-out">Đăng xuất</button></p>`;
}

const SECTION_VI = { reading: "Reading", listening: "Listening" };
const arrowIcon = `<svg aria-hidden="true"><use href="#i-arrow"/></svg>`;

function hookHtml(hook) {
  if (!hook) return "";
  if (hook.answer) return `<details class="hook"><summary>${escapeHtml(hook.text)}${arrowIcon}</summary><p>${escapeHtml(hook.answer)}</p></details>`;
  return `<a class="hook" href="${hook.href}">${escapeHtml(hook.text)}${arrowIcon}</a>`;
}

function nextBlock(next, attempts) {
  if (next.kind === "due" || next.kind === "new") {
    const why = next.kind === "due" ? `${next.due} thẻ đến hạn ôn${next.cards > next.due ? `, kèm ${next.cards - next.due} từ mới` : ""}.` : `${next.cards} từ mới hôm nay.`;
    return `<p class="next-why">${why}</p>
      <a class="primary" href="${next.href}">Học ngay · ${next.minutes} phút <span class="mono">${next.cards} thẻ</span>${arrowIcon}</a>`;
  }
  const lesson = LESSONS[next.part];
  if (next.kind === "weak") {
    const lesson = suggestTopic(attempts, next);
    if (lesson?.weak) return `<p class="next-why">Ôn thẻ xong rồi. Bạn đang sai <b>${next.wrong}/${next.total}</b> câu dạng ${TAG_VI[next.tag]}, học lại từ gốc trước nha.</p>
      <a class="primary" href="#/grammar/${lesson.topic.id}">Học lại ${lesson.topic.title} · 5 phút <span class="mono">Ngữ pháp</span>${arrowIcon}</a>`;
    return `<p class="next-why">Ôn thẻ xong rồi. Bạn đang sai <b>${next.wrong}/${next.total}</b> câu dạng ${TAG_VI[next.tag] || next.tag}, làm một bài chỉ dạng này nha.</p>
      <a class="primary" href="${next.href}">Luyện ${TAG_VI[next.tag] || next.tag} · ${next.minutes} phút <span class="mono">${lesson.title}</span>${arrowIcon}</a>`;
  }
  return `<p class="next-why">Ôn thẻ xong rồi. Tiếp theo là phần bạn làm ít nhất, xen kẽ Reading và Listening.</p>
    <a class="primary" href="${next.href}">${lesson.title} · ${lesson.size} · ${next.minutes} phút <span class="mono">${SECTION_VI[lesson.section]}</span>${arrowIcon}</a>`;
}

export function renderQuick({ deck, content, state, today, config, account }) {
  const remaining = buildSession(deck, state.cards, today, config.NEW_PER_DAY);
  const done = deck.filter((v) => state.cards[v.id]?.lastReview === today && !remaining.includes(v));
  const words = [...remaining, ...done].slice(0, 12);
  const hero = remaining[0] || done[0] || deck[0];
  const heroBox = state.cards[hero.id]?.box ?? null;
  const dueCount = remaining.filter((v) => state.cards[v.id]).length;
  const newCount = remaining.length - dueCount;
  const boxText = heroBox == null ? "Từ mới" : `Hộp ${heroBox}/5`;
  const log = buildLog(state);
  const jab = nudgeFor({ ...state, deck, today, config, jabs: content.jabs || {}, log });
  const hook = pickHook({ deck, cards: state.cards, attempts: state.attempts, content, today, tips: content.tips || [], tagNames: TAG_VI });

  const cells = words.map((v) => {
    const box = state.cards[v.id]?.box ?? null;
    const isDone = done.includes(v);
    return `
      <li class="${isDone ? "done" : ""}">
        <a href="#/review/${v.id}" style="--w:${weightForBox(box)};--wd:${widthForWord(v.front)};--len:${v.front.length}">
          <span class="w" lang="en">${escapeHtml(v.front)}</span>
          <span class="mono">${isDone ? "Xong" : box == null ? "Mới" : `Hộp ${box}`}</span>
        </a>
      </li>`;
  }).join("");
  const padsFor = (cols) => (cols - (words.length % cols)) % cols;
  const padCount = Math.max(padsFor(3), padsFor(4), padsFor(6));
  const pads = Array.from({ length: padCount }, (_, i) =>
    `<li class="pad ${[3, 4, 6].filter((c) => i < padsFor(c)).map((c) => `p${c}`).join(" ")}" aria-hidden="true"></li>`).join("");

  return `
    <div class="quick">
      <section class="account" aria-label="Tài khoản">${accountBlock(account)}</section>
      ${jab ? `<section class="jab jab-${jab.kind}" aria-label="Nhắc nhở hôm nay"><p>${escapeHtml(jab.text)}</p>${hookHtml(hook)}</section>` : ""}
      <section class="stage" aria-labelledby="hero-word">
        <div class="stage-body">
          <h1 id="hero-word" class="word" lang="en" data-weight="${weightForBox(heroBox)}" data-progress="${progressForBox(heroBox)}" style="--w:100;--len:${hero.front.length};--wd:${widthForWord(hero.front)}">${escapeHtml(hero.front)}</h1>
          <div class="axis" aria-hidden="true">
            <span class="mono">Mảnh 150</span>
            <div class="track" style="--p:0"><span class="fill"></span><span class="knob"></span></div>
            <span class="mono">900 Thuộc</span>
          </div>
        </div>
        <p class="readout mono">${escapeHtml(hero.id)} · ${boxText} · wght ${weightForBox(heroBox)} · <b>${dueCount} đến hạn, ${newCount} mới</b></p>
        <p class="meaning">${heroLine(hero)}</p>
        ${nextBlock(pickNext({ deck, cards: state.cards, attempts: state.attempts, content, today, newPerDay: config.NEW_PER_DAY }), state.attempts)}
        <a class="mono link exam-entry" href="#/exam">Thi thử có tính giờ</a>
      </section>
      <section class="cal" aria-labelledby="cal-title">${calendarHtml(log, today, today.slice(0, 7), today)}</section>
      <section class="words" aria-labelledby="words-title">
        <div class="section-head"><h2 id="words-title">Từ hôm nay</h2><span class="mono">Nét càng đậm, càng thuộc</span></div>
        <ul class="cells">${cells}${pads}</ul>
      </section>
      <section class="panel" aria-labelledby="scores-title">
        <div class="section-head"><h2 id="scores-title">Điểm của bạn</h2><span class="mono">Thang 10</span></div>
        ${SCORE_LABELS.map((pair) => scoreRow(pair, currentScores(state.attempts) || state.scores, state.baseline || config.BASELINE)).join("")}
        ${pendingBlock(translateStats(state.attempts).pending)}
      </section>
    </div>`;
}

export function fitCells(root) {
  root.querySelectorAll(".cells .w").forEach((word) => {
    word.style.fontSize = "";
    let size = parseFloat(getComputedStyle(word).fontSize);
    while (word.scrollWidth > word.clientWidth && size > 12) {
      size -= 1;
      word.style.fontSize = `${size}px`;
    }
  });
}

export function settleQuick(root) {
  const hero = root.querySelector("#hero-word");
  if (!hero) return;
  document.fonts.ready.then(() => fitCells(root));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    hero.style.setProperty("--w", hero.dataset.weight);
    root.querySelector(".axis .track")?.style.setProperty("--p", hero.dataset.progress);
  }));
}
