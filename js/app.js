import { daysUntil } from "./mastery.js";
import { loadState, todayIso, saveLocal, loadLocal, clearLocal } from "./state.js";
import { initStore, onUser, signIn, signOut, markDay, loadProgress, saveDoc, ensureBaseline } from "./store.js";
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

const config = self.APP_CONFIG;
const view = document.getElementById("view");
const today = todayIso();
const isDemo = new URLSearchParams(location.search).has("demo");
const device = matchMedia("(min-width: 1024px)").matches ? "laptop" : "phone";
let state = loadState(isDemo, today);
let content = { deck: [], part2: [], part3: [], part4: [], part5: [], part6: [], part7: [], translate: [], writing: [] };
let account = { status: isDemo || !config.FIREBASE ? "local" : "loading", online: navigator.onLine };
let unmount = null;

function parseRoute() {
  const [route, param, focus] = location.hash.replace(/^#\/?/, "").split("/");
  return { route: ["quick", "review", "reading", "listening", "progress"].includes(route) ? route : "quick", param, focus };
}

function persist(kind, id, data) {
  state[kind][id] = data;
  if (state.demo) return;
  if (account.status === "signed-in") saveDoc(account.uid, kind, id, data);
  else saveLocal(kind, state[kind]);
}

function render() {
  const { route, param, focus } = parseRoute();
  unmount?.();
  unmount = null;
  document.querySelectorAll(".nav a").forEach((link) => {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (route === "quick") {
    view.innerHTML = renderQuick({ deck: content.deck, content, state, today, config, account });
    settleQuick(view);
  } else if (route === "review" && param === "drill") {
    unmount = mountDrill(view, { deck: content.deck, cards: state.cards, today, onSave: (id, card) => persist("cards", id, card) });
  } else if (route === "review") {
    unmount = mountReview(view, { deck: content.deck, cards: state.cards, today, config, startId: param, onSave: (id, card) => persist("cards", id, card) });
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
  } else if (route === "progress") {
    unmount = mountProgress(view, { content, state, today, config, account });
  }
  const label = document.querySelector(`.nav a[data-route="${route}"] span`)?.textContent;
  document.title = route === "quick" || !label ? config.APP_NAME : `${label} · ${config.APP_NAME}`;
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
    const progress = await loadProgress(user.uid).catch(() => ({ cards: {}, attempts: {}, days: 1 }));
    for (const kind of ["cards", "attempts"]) {
      for (const [id, data] of Object.entries(loadLocal(kind))) {
        if (!progress[kind][id]) {
          progress[kind][id] = data;
          saveDoc(user.uid, kind, id, data);
        }
      }
      clearLocal(kind);
    }
    const baseline = await ensureBaseline(user.uid, config.BASELINE).catch(() => config.BASELINE);
    state = { ...loadState(false, today), cards: progress.cards, attempts: progress.attempts, baseline, scores: { ...baseline } };
    warmIfPending();
    account = { status: "signed-in", uid: user.uid, name: user.displayName || user.email, days: Math.max(1, progress.days), online: navigator.onLine };
    if (!["review", "reading", "listening"].includes(parseRoute().route) || !parseRoute().param) render();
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
  render();
  warmIfPending();
  if (account.status === "loading") connectStore();
  window.addEventListener("hashchange", () => { render(); view.focus({ preventScroll: true }); window.scrollTo(0, 0); });
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => fitCells(view), 150); });
}

if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) location.reload(); });
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

start();
