import { daysUntil } from "./mastery.js";
import { loadState, todayIso } from "./state.js";
import { initStore, onUser, signIn, signOut, markDay, loadProgress } from "./store.js";
import { renderQuick, settleQuick, fitCells } from "./views/quick.js";
import { renderSoon, SOON_ROUTES } from "./views/soon.js";

const config = self.APP_CONFIG;
const view = document.getElementById("view");
const today = todayIso();
const isDemo = new URLSearchParams(location.search).has("demo");
const device = matchMedia("(min-width: 1024px)").matches ? "laptop" : "phone";
let state = loadState(isDemo, today);
let vocab = [];
let account = { status: isDemo || !config.FIREBASE ? "local" : "loading", online: navigator.onLine };

function currentRoute() {
  const route = location.hash.replace(/^#\/?/, "").split("/")[0];
  return route === "quick" || SOON_ROUTES.includes(route) ? route : "quick";
}

function render() {
  const route = currentRoute();
  document.querySelectorAll(".nav a").forEach((link) => {
    if (link.dataset.route === route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  view.innerHTML = route === "quick" ? renderQuick({ vocab, state, today, config, account }) : renderSoon(route);
  if (route === "quick") settleQuick(view);
  document.title = route === "quick" ? config.APP_NAME : `${document.querySelector(`.nav a[data-route="${route}"] span`).textContent} · ${config.APP_NAME}`;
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
    state = { ...loadState(false, today), cards: progress.cards };
    account = { status: "signed-in", name: user.displayName || user.email, days: Math.max(1, progress.days), online: navigator.onLine };
    render();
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
  window.addEventListener(type, () => { account = { ...account, online: navigator.onLine }; if (currentRoute() === "quick") render(); });
}

async function start() {
  document.getElementById("countdown").textContent = `${daysUntil(config.EXAM_DATE, today)} ngày · ${config.TARGET_SCORE}+`;
  if (isDemo) document.querySelector(".top").insertAdjacentHTML("beforeend", `<span class="demo-flag mono">Dữ liệu mẫu</span>`);
  try {
    vocab = await (await fetch("content/vocab.json")).json();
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
