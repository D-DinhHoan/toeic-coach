import { daysUntil } from "./mastery.js";
import { loadState, todayIso, saveLocal, loadLocal, clearLocal } from "./state.js";
import { initStore, onUser, signIn, signOut, markDay, loadProgress, saveDoc, ensureBaseline, logDay, setPush } from "./store.js";
import { addToDay, COUNTERS } from "./daylog.js";
import { buildSession } from "./srs.js";
import { loadContent } from "./content.js";
import { renderQuick, settleQuick, fitCells } from "./views/quick.js";
import { mountReview } from "./views/review.js";
import { mountDrill } from "./views/drill.js";
import { mountReading } from "./views/reading.js";
import { mountTranslate, mountWriting, mountQueue } from "./views/translate.js";
import { mountListening } from "./views/listening.js";
import { warmUp } from "./grader.js";
import { translateStats, GRADED_PARTS } from "./practice.js";
import { mountProgress } from "./views/progress.js";
import { wireCalendar } from "./views/calendar.js";
import { mountExam } from "./views/exam.js";
import { mountGrammar } from "./views/grammar.js";
import { mountLook } from "./views/look.js";
import { loadLook, paintLook } from "./look.js";
import { showWall } from "./wall.js";
import { slide } from "./motion.js";

const config = self.APP_CONFIG;
const view = document.getElementById("view");
const nav = document.querySelector(".nav");
const tabs = [...nav.querySelectorAll("a")].map((link) => link.dataset.route);
const today = todayIso();
const isDemo = new URLSearchParams(location.search).has("demo");
const device = matchMedia("(min-width: 1024px)").matches ? "laptop" : "phone";
let state = loadState(isDemo, today);
let content = { deck: [], part2: [], part3: [], part4: [], part5: [], part6: [], part7: [], translate: [], writing: [] };
let account = { status: isDemo || !config.FIREBASE ? "local" : "loading", online: navigator.onLine };
let unmount = null;

function parseRoute() {
  const [route, param, focus] = location.hash.replace(/^#\/?/, "").split("/");
  return { route: ["quick", "review", "reading", "listening", "progress", "exam", "grammar", "look"].includes(route) ? route : "quick", param, focus };
}

function persist(kind, id, data) {
  state[kind][id] = data;
  if (state.demo) return;
  if (account.status === "signed-in") saveDoc(account.uid, kind, id, data);
  else saveLocal(kind, state[kind]);
}

function noteDay(delta) {
  state.days[today] = addToDay(state.days[today], delta);
  if (state.demo) return;
  if (account.status === "signed-in") logDay(account.uid, today, delta);
  else saveLocal("days", state.days);
}

function checkCleared() {
  if (account.status !== "loading" && content.deck.length && !state.days[today]?.cleared && !buildSession(content.deck, state.cards, today, config.NEW_PER_DAY).length) noteDay({ cleared: true });
}

function waitingView(route, param) {
  if (inRoom(route, param)) return "";
  if (account.status === "loading" && ["review", "exam"].includes(route)) return `<section class="soon"><p role="status">Đang tải tiến độ của bạn…</p></section>`;
  if (account.status === "failed" && !["reading", "listening", "grammar", "look"].includes(route)) {
    return `<section class="soon"><h1>Chưa tải được tiến độ</h1>
      <p>Tiến độ của bạn vẫn an toàn trên tài khoản. App tạm khóa Ôn thẻ để không ghi đè lên nó. Kiểm tra mạng rồi tải lại nha. Trong lúc chờ, bạn vẫn làm được Ngữ pháp, Reading và Listening.</p>
      <button type="button" class="secondary" data-action="reload">Tải lại</button></section>`;
  }
  return "";
}

const inRoom = (route, param) => route === "exam" && param === "run";

function reloadIfNewDay() {
  if (todayIso() === today || parseRoute().route === "exam") return false;
  location.reload();
  return true;
}

function render() {
  const { route, param, focus } = parseRoute();
  unmount?.();
  unmount = null;
  const waiting = waitingView(route, param);
  showWall(loadLook(), { calm: inRoom(route, param) });
  document.querySelectorAll("[data-route]").forEach((link) => {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (tabs.includes(route)) nav.style.setProperty("--at", tabs.indexOf(route));
  if (waiting) {
    view.innerHTML = waiting;
  } else if (route === "quick") {
    view.innerHTML = renderQuick({ deck: content.deck, content, state, today, config, account });
    settleQuick(view);
    wireCalendar(view, { state, today });
  } else if (route === "review" && param === "drill") {
    unmount = mountDrill(view, { deck: content.deck, cards: state.cards, today, onSave: (id, card) => persist("cards", id, card), onAnswer: (ok) => noteDay({ drilled: 1, drillMissed: ok ? 0 : 1 }) });
  } else if (route === "review") {
    unmount = mountReview(view, { deck: content.deck, cards: state.cards, today, config, startId: param, onSave: (id, card) => { persist("cards", id, card); noteDay({ reviewed: 1 }); checkCleared(); } });
  } else if (route === "reading" && param === "queue") {
    unmount = mountQueue(view, { items: [...content.translate, ...content.writing], attempts: state.attempts, device, config, onSave: (id, attempt) => persist("attempts", id, attempt) });
  } else if (route === "reading" && param === "writing") {
    unmount = mountWriting(view, { items: content.writing, attempts: state.attempts, device, config, onSave: (id, attempt) => persist("attempts", id, attempt) });
  } else if (route === "reading" && param === "translate") {
    unmount = mountTranslate(view, { items: content.translate, attempts: state.attempts, device, config, onSave: (id, attempt) => persist("attempts", id, attempt) });
  } else if (route === "reading") {
    unmount = mountReading(view, { part: param, focus, content, attempts: state.attempts, device, onSave: (id, attempt) => persist("attempts", id, attempt) });
  } else if (route === "listening") {
    unmount = mountListening(view, { part: param, focus, content, attempts: state.attempts, device, onSave: (id, attempt) => persist("attempts", id, attempt) });
  } else if (route === "grammar") {
    unmount = mountGrammar(view, { id: param, run: focus === "run", content, attempts: state.attempts, device, onSave: (id, attempt) => persist("attempts", id, attempt) });
  } else if (route === "exam") {
    unmount = mountExam(view, { id: param, exams: state.exams, content, device, demo: state.demo, onSave: (id, exam) => persist("exams", id, exam) });
  } else if (route === "look") {
    unmount = mountLook(view);
  } else if (route === "progress") {
    const push = { supported: account.status === "signed-in" && "Notification" in window && "PushManager" in window, on: Boolean(loadLocal("push").on) && globalThis.Notification?.permission === "granted" };
    unmount = mountProgress(view, { content, state, today, config, account, push, onPush: async (on) => {
      const result = await setPush(account.uid, device, on);
      saveLocal("push", { on: result });
      return result;
    } });
  }
  const label = document.querySelector(`.nav a[data-route="${route}"] span`)?.textContent || { exam: "Thi thử", look: "Giao diện" }[route];
  document.title = route === "quick" || !label ? config.APP_NAME : `${label} · ${config.APP_NAME}`;
}

const place = () => {
  const tab = tabs.indexOf(parseRoute().route);
  return { tab: tab < 0 ? 0.5 : tab, depth: location.hash.split("/").length };
};
let here = place();
function slidePage() {
  const from = here;
  here = place();
  const step = 24 * (Math.sign(here.tab - from.tab || here.depth - from.depth) || 1);
  slide(view.children, here.tab !== from.tab && device === "laptop" ? { y: step } : { x: step });
}

let warmed = false;
function warmIfPending() {
  if (warmed || device !== "laptop" || !translateStats(state.attempts, GRADED_PARTS).pending) return;
  warmed = true;
  warmUp({ url: config.OLLAMA_URL, model: config.MODEL });
}

async function connectStore() {
  try {
    await initStore(config.FIREBASE);
  } catch {
    account = { status: "local", online: navigator.onLine };
    return render();
  }
  onUser(async (user) => {
    if (!user) {
      state = loadState(false, today);
      account = { status: "signed-out", online: navigator.onLine };
      return render();
    }
    markDay(user.uid, today, device);
    const progress = await loadProgress(user.uid).catch(() => null);
    if (!progress) {
      account = { status: "failed", online: navigator.onLine };
      return render();
    }
    for (const kind of ["cards", "attempts", "exams"]) {
      for (const [id, data] of Object.entries(loadLocal(kind))) {
        if (!progress[kind][id]) {
          progress[kind][id] = data;
          saveDoc(user.uid, kind, id, data);
        }
      }
      clearLocal(kind);
    }
    for (const [day, rec] of Object.entries(loadLocal("days"))) {
      const delta = Object.fromEntries([...COUNTERS, "cleared"].filter((k) => rec[k]).map((k) => [k, rec[k]]));
      progress.days[day] = addToDay(progress.days[day], delta);
      logDay(user.uid, day, delta);
    }
    clearLocal("days");
    const baseline = await ensureBaseline(user.uid, config.BASELINE).catch(() => config.BASELINE);
    state = { ...loadState(false, today), cards: progress.cards, attempts: progress.attempts, days: progress.days, exams: progress.exams, baseline, scores: { ...baseline } };
    warmIfPending();
    account = { status: "signed-in", uid: user.uid, name: user.displayName || user.email, days: Math.max(1, Object.keys(progress.days).length), online: navigator.onLine };
    checkCleared();
    const { route, param } = parseRoute();
    if (!["reading", "listening", "grammar", "look"].includes(route) && !inRoom(route, param) || !param) render();
  });
}

view.addEventListener("click", async (event) => {
  const action = event.target.closest("[data-action]")?.dataset.action;
  if (action === "sign-in") {
    try {
      await signIn();
    } catch (error) {
      account = { ...account, error: `Chưa đăng nhập được (${error.code || "lỗi mạng"}). Thử lại nha.` };
      render();
    }
  }
  if (action === "sign-out") await signOut();
  if (action === "reload") location.reload();
});

for (const type of ["online", "offline"]) {
  window.addEventListener(type, () => { account = { ...account, online: navigator.onLine }; if (parseRoute().route === "quick") render(); });
}

async function start() {
  document.getElementById("countdown").textContent = `${daysUntil(config.EXAM_DATE, today)} ngày · ${config.TARGET_SCORE}+`;
  if (isDemo) document.querySelector(".top").insertAdjacentHTML("beforeend", `<span class="demo-flag mono">Dữ liệu mẫu</span>`);
  try {
    content = await loadContent();
  } catch {
    view.innerHTML = `<section class="soon"><p>Chưa tải được bài học. Kiểm tra mạng rồi mở lại app nha.</p></section>`;
    return;
  }
  checkCleared();
  render();
  warmIfPending();
  if (account.status === "loading") connectStore();
  document.addEventListener("visibilitychange", () => { if (!document.hidden && ![...view.querySelectorAll("textarea")].some((box) => box.value.trim())) reloadIfNewDay(); });
  window.addEventListener("hashchange", () => { if (reloadIfNewDay()) return; render(); view.focus({ preventScroll: true }); window.scrollTo(0, 0); slidePage(); });
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => fitCells(view), 150); });
}

if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) location.reload(); });
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

const dress = (look) => { paintLook(look); showWall(look, { calm: inRoom(...Object.values(parseRoute())) }); };
window.addEventListener("look", (event) => dress(event.detail));
dress(loadLook());
start();
