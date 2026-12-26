importScripts("config.js");

const CACHE = `toeic-coach-${self.APP_CONFIG.CACHE_VERSION}`;
const SHELL = [
  "./",
  "index.html",
  "config.js",
  "manifest.webmanifest",
  "css/fonts.css",
  "css/style.css", "css/wall.css", "css/look.css",
  "js/app.js",
  "js/mastery.js",
  "js/motion.js",
  "js/state.js",
  "js/store.js",
  "js/grader.js",
  "js/views/quick.js",
  "js/views/review.js", "js/views/reading.js", "js/views/translate.js", "js/views/listening.js", "js/views/writing.js", "js/speech.js", "js/practice.js", "js/quick.js", "js/report.js", "js/views/progress.js", "js/drill.js", "js/views/drill.js", "js/daylog.js", "js/jabs.js", "js/hooks.js", "js/views/calendar.js", "js/exam.js", "js/views/exam.js", "js/views/examroom.js", "js/grammar.js", "js/views/grammar.js", "js/look.js", "js/wall.js", "js/views/look.js",
  "js/srs.js",
  "js/review.js",
  "js/content.js",
  "content/vocab.json",
  "content/grammar.json", "content/part5.json", "content/part6.json", "content/part7.json", "content/translate.json", "content/listening.json", "content/writing.json", "content/jabs.json", "content/tips.json",
  "content/lessons/present.json", "content/lessons/past-vs-perfect.json", "content/lessons/perfect-by.json", "content/lessons/future-time.json", "content/lessons/passive.json", "content/lessons/causative.json", "content/lessons/verb-pattern.json", "content/lessons/subjunctive.json", "content/lessons/conditional.json", "content/lessons/inversion.json", "content/lessons/openers.json", "content/lessons/connectors.json", "content/lessons/relative.json", "content/lessons/word-form.json", "content/lessons/agreement.json", "content/lessons/time-prep.json",
  "assets/fonts/roboto-flex-latin.woff2",
  "assets/fonts/roboto-flex-latin-ext.woff2",
  "assets/fonts/roboto-flex-vietnamese.woff2",
  "assets/fonts/jetbrains-mono-latin.woff2",
  "assets/fonts/jetbrains-mono-latin-ext.woff2",
  "assets/fonts/jetbrains-mono-vietnamese.woff2",
  "assets/icons/icon-192.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png"
];
const SDK = "https://www.gstatic.com/firebasejs/13.5.1";
const SDK_FILES = ["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"].map((file) => `${SDK}/${file}`);

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll([...SHELL.map((url) => new Request(url, { cache: "reload" })), ...SDK_FILES])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("toeic-coach-") && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("push", (event) => {
  let msg = {};
  try { msg = event.data?.json() || {}; } catch {}
  const data = { ...(msg.notification || {}), ...(msg.data || {}) };
  event.waitUntil(self.registration.showNotification(data.title || "TOEIC Coach", {
    body: data.body || "Hôm nay chưa học đủ đâu đấy.",
    icon: "assets/icons/icon-192.png",
    tag: "nudge",
    data: { url: new URL(data.url || "./#/quick", self.registration.scope).href }
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || self.registration.scope;
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    const open = windows.find((w) => w.url.startsWith(self.registration.scope));
    return open ? open.navigate(url).then((w) => (w || open).focus()) : self.clients.openWindow(url);
  }));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || (new URL(request.url).origin !== location.origin && !request.url.startsWith(SDK))) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: request.mode === "navigate" });
      const network = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => cached || cache.match("index.html"));
      return cached || network;
    })
  );
});
