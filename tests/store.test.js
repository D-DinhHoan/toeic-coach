import { test } from "node:test";
import assert from "node:assert/strict";
import { loadProgress } from "../js/store.js";

const snap = (docs, fromCache) => ({ metadata: { fromCache }, docs: Object.entries(docs).map(([id, data]) => ({ id, data: () => data })) });
const fakeApi = (server, cache) => ({
  db: {},
  fs: {
    collection: (db, users, uid, kind) => kind,
    getDocs: async (kind) => { if (!server) throw new Error("resource-exhausted"); return snap(server[kind] || {}, false); },
    getDocsFromCache: async (kind) => snap(cache?.[kind] || {}, true)
  }
});
const saved = { cards: { "v-meet": { box: 4 } }, attempts: { a: { ts: 1 } }, days: { "2026-12-21": { reviewed: 3 } }, exams: { "x-1": { title: "Đề 1" } } };

test("loadProgress: đọc từ server, người mới chưa có thẻ vẫn vào được", async () => {
  assert.deepEqual(await loadProgress("u", fakeApi(saved)), saved);
  assert.deepEqual((await loadProgress("u", fakeApi({}))).cards, {});
});

test("loadProgress: server lỗi thì dùng cache", async () => {
  assert.deepEqual(await loadProgress("u", fakeApi(null, saved)), saved);
});

test("loadProgress: server lỗi, cache trống thì báo lỗi, không trả tiến độ rỗng", async () => {
  await assert.rejects(loadProgress("u", fakeApi(null, null)), /progress-unavailable/);
});
