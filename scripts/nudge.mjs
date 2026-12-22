import { readFileSync } from "node:fs";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { todayIso } from "../js/state.js";
import { toDeck } from "../js/content.js";
import { nudgeFor } from "../js/jabs.js";
import { pickHook } from "../js/hooks.js";
import { TAG_VI } from "../js/views/reading.js";

globalThis.self = globalThis;
await import("../config.js");
const config = self.APP_CONFIG;
const read = (name) => JSON.parse(readFileSync(new URL(`../content/${name}.json`, import.meta.url), "utf8"));
const deck = toDeck(read("vocab"), read("grammar"));
const jabs = read("jabs");
const tips = read("tips");
const content = { part5: read("part5"), part6: read("part6"), part7: read("part7"), ...read("listening") };
const DEAD = ["messaging/registration-token-not-registered", "messaging/invalid-registration-token"];

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = getFirestore();
const fcm = getMessaging();
const today = todayIso();
const toMap = (snap) => Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));

let failed = false;
for (const user of await db.collection("users").listDocuments()) {
  const pushRef = user.collection("meta").doc("push");
  const devices = Object.entries((await pushRef.get()).data()?.tokens || {});
  if (!devices.length) continue;
  const [cards, attempts, days, exams] = await Promise.all(["cards", "attempts", "days", "exams"].map((kind) => user.collection(kind).get().then(toMap)));
  const jab = nudgeFor({ cards, attempts, days, exams, deck, today, config, jabs });
  if (!jab || jab.kind === "done") {
    console.log(`${today}: đạt, bỏ qua`);
    continue;
  }
  const hook = pickHook({ deck, cards, attempts, content, today, tips, tagNames: TAG_VI });
  const res = await fcm.sendEachForMulticast({
    tokens: devices.map(([, token]) => token),
    data: { title: jab.text, body: hook?.text || "Mở app ra xem hôm nay còn thiếu gì.", url: `./${hook?.href || "#/quick"}` },
    webpush: { headers: { Urgency: "high", TTL: "14400" } }
  });
  const dead = devices.filter((_, i) => DEAD.includes(res.responses[i].error?.code)).map(([device]) => device);
  if (dead.length) await pushRef.set({ tokens: Object.fromEntries(dead.map((device) => [device, FieldValue.delete()])) }, { merge: true });
  const errors = res.responses.filter((r) => r.error && !DEAD.includes(r.error.code)).map((r) => r.error.code);
  if (errors.length) failed = true;
  console.log(`${today}: ${jab.kind} + ${hook?.kind || "không có câu tò mò"}, gửi ${res.successCount}/${devices.length}, xóa ${dead.length} token hết hạn${errors.length ? `, lỗi ${errors.join(", ")}` : ""}`);
}
if (failed) process.exit(1);
