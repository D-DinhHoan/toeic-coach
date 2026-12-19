import { daysUntil } from "./mastery.js";
import { loadState, todayIso, saveLocalCards, loadLocalCards, clearLocalCards } from "./state.js";
import { initStore, onUser, signIn, signOut, markDay, loadProgress, saveCard } from "./store.js";
import { loadContent } from "./content.js";
import { renderQuick, settleQuick, fitCells } from "./views/quick.js";
import { mountReview } from "./views/review.js";
import { renderSoon, SOON_ROUTES } from "./views/soon.js";

const config = self.APP_CONFIG;
const view = document.getElementById("view");
const today = todayIso();
const isDemo = new URLSearchParams(location.search).has("demo");
const device = matchMedia("(min-width: 1024px)").matches ? "laptop" : "phone";
let state = loadState(isDemo, today);
let deck = [];
let account = { status: isDemo || !config.FIREBASE ? "local" : "loading", online: navigator.onLine };
let unmount = null;

function parseRoute() {
  const [route, param] = location.hash.replace(/^#\/?/, "").split("/");
  return { route: route === "quick" || route === "review" || SOON_ROUTES.includes(route) ? route : "quick", param };
}

function persistCard(id, card) {
  state.cards[id] = card;
  if (state.demo) return;
  if (account.status === "signed-in") saveCard(account.uid, id, card);
  else saveLocalCards(state.cards);
}

function render() {
  const { route, param } = parseRoute();
  unmount?.();
  unmount = null;
  document.querySelectorAll(".nav a").forEach((link) => {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  if (route === "quick") {
    view.innerHTML = renderQuick({ deck, state, today, config, account });
    settleQuick(view);
  } else if (route === "review") {
    unmount = mountReview(view, { deck, cards: state.cards, today, config, startId: param, onSave: persistCard });
  } else {
    view.innerHTML = renderSoon(route);
  }
  const label = document.querySelector(`.nav a[data-route="${route}"] span`)?.textContent;
  document.title = route === "quick" || !label ? config.APP_NAME : `${label} · ${config.APP_NAME}`;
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
    const progress = await loadProgress(user.uid).catch(() => ({ cards: {}, days: 1 }));
    const local = loadLocalCards();
    for (const [id, card] of Object.entries(local)) {
      if (!progress.cards[id]) {
        progress.cards[id] = card;
        saveCard(user.uid, id, card);
      }
    }
    clearLocalCards();
    state = { ...loadState(false, today), cards: progress.cards };
    account = { status: "signed-in", uid: user.uid, name: user.displayName || user.email, days: Math.max(1, progress.days), online: navigator.onLine };
    if (parseRoute().route !== "review") render();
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
    deck = (await loadContent()).deck;
  } catch {
    view.innerHTML = `<section class="soon"><p>Chưa tải được bài học. Kiểm tra mạng rồi mở lại app nha.</p></section>`;
    return;
  }
  render();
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
