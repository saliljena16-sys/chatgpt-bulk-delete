const test = require("node:test");
const assert = require("node:assert/strict");
require("../core.js");
require("../history.js");
const {readPage, changeChat} = globalThis.BulkChatCore;
const {History, matches, timestamp, runBatch} = globalThis.BulkHistory;
const json = data => async () => ({ok: true, json: async () => data});
const day = 86400000;
const now = Date.UTC(2026, 5, 10);
const chats = [
  {id: "a", title: "SQL   Notes", time: now - day},
  {id: "b", title: "other", time: null},
  {id: "c", title: "sql notes ", time: now - 31 * day},
  {id: "d", title: "SQL notes 2", time: now - 30 * day}
];
const ids = options => matches(chats, options).map(c => c.id);

test("dates support seconds, milliseconds and ISO without treating missing dates as ancient", () => {
  for (const value of [now, now / 1000, String(now / 1000), new Date(now).toISOString()]) {
    assert.equal(timestamp(value), now);
  }
  for (const bad of ["", null, "bad date", Infinity]) assert.equal(timestamp(bad), null);
  assert.deepEqual(ids({now, age: "30"}), ["c"]);
  assert.deepEqual(ids({order: "old"}), ["c", "d", "a", "b"]);
});

test("multi-word search and normalized repeated titles are scoped to loaded chats", () => {
  assert.deepEqual(ids({query: "  NOTES sql "}), ["a", "d", "c"]);
  assert.deepEqual(ids({group: "repeated"}), ["a", "c"]);
  assert.deepEqual(ids({group: "repeated", age: "7", now}), ["c"]);
  assert.deepEqual(ids({group: "selected", selected: new Set(["d", "a"])}), ["a", "d"]);
  assert.deepEqual(ids({group: "kept", kept: new Set(["c"])}), ["c"]);
});

test("server-side pagination counts raw records, skips archived records and respects short pages", async () => {
  const page = await readPage(json({
    items: [{id: "a", is_archived: true}, {id: "b", pinned_time: 123}, {id: "c", is_visible: false}],
    total: 6
  }), "fake", 0);
  assert.equal(page.chats.length, 1);
  assert.equal(page.chats[0].pinned, true);
  assert.equal(page.next, 3);
  assert.equal(page.more, true);
  assert.equal((await readPage(json({items: [], total: 6}), "fake", 3)).more, false);
});

test("overlapping pages never duplicate a target, protected chats cannot enter a batch", () => {
  const h = new History();
  const page = {chats: [...chats, {id: "pin", pinned: true}], next: 5, total: 8, more: true};
  h.add(page, "a");
  h.add(page, "a");
  h.choose(page.chats, true);
  h.protect("b", true);
  h.choose([chats[1]], true);
  assert.deepEqual(h.targets("delete").map(c => c.id), ["c", "d"]);
  h.confirmed(chats[2], "archive");
  assert.equal(h.offset, 4);
  assert.equal(h.total, 7);
  assert.deepEqual(h.targets("restore"), [chats[2]]);
  h.confirmed(chats[2], "restore");
  assert.equal(h.offset, 5);
  assert.equal(h.total, 8);
  assert.equal(h.selected.has("c"), false);
  assert.deepEqual(h.targets("restore"), []);
  h.confirmed(chats[3], "delete");
  assert.equal(h.rows.has("d"), false);
  assert.deepEqual(h.targets("restore"), []);
});

test("archive and restore send only their own patch and reject unverified responses", async () => {
  for (const action of ["archive", "restore"]) {
    await changeChat(async (url, options) => {
      assert.equal(url, "/backend-api/conversation/a");
      assert.equal(options.redirect, "error");
      assert.deepEqual(JSON.parse(options.body), {is_archived: action === "archive"});
      return {ok: true, json: async () => ({success: true})};
    }, "fake", "a", action);
  }
  await assert.rejects(changeChat(json({success: "true"}), "fake", "a", "delete"), /did not confirm/);
  await assert.rejects(changeChat(json({}), "fake", "a", "unknown"), /Unknown action/);
  await assert.rejects(changeChat(async () => ({ok: false, status: 429}), "fake", "a", "archive"), /Wait/);
  await assert.rejects(changeChat(async () => ({ok: true, json() { throw Error(); }}), "fake", "a", "delete"), /verify/);
});

test("a stop finishes only the active request", async () => {
  const sent = [];
  const result = await runBatch({
    targets: chats, send: async c => sent.push(c.id), confirmed() {},
    wait: async () => {}, stopped: () => sent.length > 0
  });
  assert.deepEqual(sent, ["a"]);
  assert.deepEqual(result, {done: 1});
});

test("lost responses are not counted, retried, or followed by other writes", async () => {
  const sent = [], confirmed = [];
  const result = await runBatch({
    targets: chats,
    send: async c => {
      sent.push(c.id);
      if (c.id === "b") throw Error("connection lost");
    },
    confirmed: c => confirmed.push(c.id), wait: async () => {}, stopped: () => false
  });
  assert.deepEqual(sent, ["a", "b"]);
  assert.deepEqual(confirmed, ["a"]);
  assert.equal(result.uncertain.id, "b");
  assert.equal(result.done, 1);
});
