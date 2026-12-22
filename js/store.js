export const SDK = "https://www.gstatic.com/firebasejs/13.5.1";

let api = null;

export async function initStore(firebaseConfig) {
  if (!firebaseConfig) return false;
  const [app, auth, fs] = await Promise.all([
    import(`${SDK}/firebase-app.js`),
    import(`${SDK}/firebase-auth.js`),
    import(`${SDK}/firebase-firestore.js`)
  ]);
  const firebaseApp = app.initializeApp(firebaseConfig);
  const db = fs.initializeFirestore(firebaseApp, {
    localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() })
  });
  api = { app: firebaseApp, auth: auth.getAuth(firebaseApp), lib: auth, db, fs };
  return true;
}

export function onUser(callback) {
  api.lib.onAuthStateChanged(api.auth, callback);
}

export async function signIn() {
  const provider = new api.lib.GoogleAuthProvider();
  try {
    await api.lib.signInWithPopup(api.auth, provider);
  } catch (error) {
    if (error.code === "auth/popup-blocked" || error.code === "auth/operation-not-supported-in-this-environment") {
      return api.lib.signInWithRedirect(api.auth, provider);
    }
    if (error.code !== "auth/popup-closed-by-user" && error.code !== "auth/cancelled-popup-request") throw error;
  }
}

export function signOut() {
  return api.lib.signOut(api.auth);
}

export function markDay(uid, day, device) {
  const { doc, setDoc, serverTimestamp } = api.fs;
  setDoc(doc(api.db, "users", uid, "days", day), { device, openedAt: serverTimestamp() }, { merge: true }).catch(() => {});
}

export function logDay(uid, day, delta) {
  const { doc, setDoc, increment } = api.fs;
  const data = Object.fromEntries(Object.entries(delta).filter(([, v]) => v).map(([k, v]) => [k, v === true ? true : increment(v)]));
  setDoc(doc(api.db, "users", uid, "days", day), data, { merge: true }).catch(() => {});
}

export async function setPush(uid, device, on) {
  const msg = await import(`${SDK}/firebase-messaging.js`);
  if (!(await msg.isSupported())) throw new Error("unsupported");
  const messaging = msg.getMessaging(api.app);
  const { doc, setDoc, deleteField, serverTimestamp } = api.fs;
  const ref = doc(api.db, "users", uid, "meta", "push");
  if (!on) {
    await msg.deleteToken(messaging).catch(() => {});
    await setDoc(ref, { tokens: { [device]: deleteField() }, updatedAt: serverTimestamp() }, { merge: true });
    return false;
  }
  if ((await Notification.requestPermission()) !== "granted") throw new Error("denied");
  const token = await msg.getToken(messaging, { vapidKey: self.APP_CONFIG.VAPID_KEY, serviceWorkerRegistration: await navigator.serviceWorker.ready });
  await setDoc(ref, { tokens: { [device]: token }, updatedAt: serverTimestamp() }, { merge: true });
  return true;
}

export async function ensureBaseline(uid, placement) {
  const { doc, getDoc, setDoc } = api.fs;
  const ref = doc(api.db, "users", uid, "meta", "baseline");
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  setDoc(ref, { ...placement, source: "placement" }).catch(() => {});
  return placement;
}

export function saveDoc(uid, kind, id, data) {
  const { doc, setDoc } = api.fs;
  setDoc(doc(api.db, "users", uid, kind, id), data).catch(() => {});
}

export async function loadProgress(uid, { db, fs } = api) {
  const { collection, getDocs, getDocsFromCache } = fs;
  const read = (ref) => getDocs(ref).catch(() => getDocsFromCache(ref));
  const [cards, attempts, days, exams] = await Promise.all(["cards", "attempts", "days", "exams"].map((kind) => read(collection(db, "users", uid, kind))));
  if (cards.metadata.fromCache && !cards.docs.length) throw new Error("progress-unavailable");
  const toMap = (snap) => Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
  return { cards: toMap(cards), attempts: toMap(attempts), days: toMap(days), exams: toMap(exams) };
}
