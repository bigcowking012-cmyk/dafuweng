import test from "node:test";
import assert from "node:assert/strict";
import { setupGame, act, expire, extend, worth, view } from "../public/game.js";
import { roles } from "../public/roles.js";
import { pack, unpack, resume } from "../public/saves.js";
import { resumeClock } from "../rooms-store.js";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";

function make(map = "bay", limit = 300, version) {
  const ids = [11, 12, 1, 3];
  const g = setupGame(
    ids.map((i) => roles[i].name),
    limit,
    ids,
    map,
    version,
  );
  for (const p of g.players.slice(1)) p.auto = true;
  return g;
}
test("both cities preserve holdings, reports, events, roles and the debug grant", () => {
  for (const map of ["bay", "maple"]) {
    const g = make(map, 0),
      p = g.players[0];
    p.hold.s1 = 2;
    p.basis.s1 = 4000;
    p.vehicle = { type: "car", skin: 1 };
    p.serial = { id: "F_found_item", day: 1 };
    g.checked = 1;
    g.board.find((t) => t.price).owner = 0;
    const ui = { diceGranted: true, seen: ["abc"], paper: 7, soloAck: "1/a" };
    const restored = resume(pack(g, ui, 600), 1600);
    assert.deepEqual(restored.ui, ui);
    assert.deepEqual(restored.g, JSON.parse(JSON.stringify(g)));
    assert.equal(worth(restored.g, restored.g.players[0]), worth(g, p));
  }
});
test("waiting at a bank and transfer receipt survive without a second payment", () => {
  const g = make("maple", 300, 1),
    p = g.players[0];
  p.direction = 15;
  assert(act(g, p, { round: 1, op: "roll", n: 2 }, 2000));
  const a = resume(pack(g, {}, 2100), 5100).g,
    q = a.players[0];
  assert.equal(q.visit, "bank");
  assert.equal(q.pos, 16);
  assert(act(a, q, { op: "decline", round: 1, k: q.pos }, 5200));
  const transfer = {
    op: "transfer",
    round: 1,
    n: 500,
    k: q.bankSerial,
    revision: 0,
  };
  assert(act(a, q, transfer, 5250));
  const b = resume(pack(a, {}, 5500), 9900).g;
  assert(!act(b, b.players[0], transfer, 9950));
  assert.equal(b.players[0].bank, 21500);
  assert.equal(b.players[0].cash, 23500);
});
test("pending land purchase keeps its remaining window and settles exactly once", () => {
  const g = make(),
    p = g.players[0],
    t = g.board.find((t) => t.price && !t.big && !t.office);
  p.pos = t.parcel;
  p.roll = 1;
  assert(act(g, p, { round: 1, op: "buy" }, 2000));
  const price = t.price,
    after = p.cash,
    end = g.auctions[t.parcel].end;
  const restored = resume(pack(g, {}, end - 321), 500000).g;
  expire(restored, 500320);
  assert.equal(restored.board[t.parcel].owner, -1);
  expire(restored, 500321);
  expire(restored, 500322);
  assert.equal(restored.board[t.parcel].owner, 0);
  assert.equal(restored.players[0].cash, after);
  assert.equal(after, 24000 - price);
});
test("freezing a room preserves game days, private quotes and absolute action clocks", () => {
  const g = make(),
    p = g.players[0];
  p.cover = 11;
  p.choice = { end: 1300 };
  p.rentDue = { end: 1400 };
  p.navEnd = 1500;
  g.swap = { end: 1600 };
  g.sale = { next: 1700 };
  g.auctions[4] = { end: 1800, offers: { 0: 3000 }, members: [0, 1] };
  const r = { g, paused: 1200, grace: 2100, until: 3000 };
  resumeClock(r, 91200);
  resumeClock(r, 95000);
  assert.deepEqual(
    [
      p.choice.end,
      p.rentDue.end,
      p.navEnd,
      g.swap.end,
      g.sale.next,
      g.auctions[4].end,
      r.grace,
      r.until,
    ],
    [91300, 91400, 91500, 91600, 91700, 91800, 92100, 93000],
  );
  assert.equal(p.cover, 11);
  assert.equal(g.round, 1);
  delete g.sale;
  delete g.swap;
  assert.deepEqual(view(g, 1).auctions[4].offers, {});
});
test("stage rankings reload without extending twice", () => {
  const g = make();
  g.round = 300;
  g.over = true;
  const saved = resume(pack(g, {})).g;
  assert(extend(saved, 300));
  assert(!extend(saved, 300));
  assert.equal(saved.round, 301);
  assert.equal(saved.limit, 350);
});
test("damaged, incompatible or non-solo imports are rejected", () => {
  const g = make(),
    raw = pack(g, {});
  for (const x of [
    "{}",
    raw.slice(1),
    raw.replace("陶小釉", "路人甲"),
    JSON.stringify({ ...JSON.parse(raw), version: 2 }),
  ])
    assert.throws(() => unpack(x));
  g.board.pop();
  assert.throws(() => unpack(pack(g, {})));
  assert.throws(() => unpack(pack(setupGame(["甲", "乙"]), {})));
});
test(
  "room survives a process restart and only original seats can resume",
  { timeout: 12000 },
  async (t) => {
    const dir = await mkdtemp(join(tmpdir(), "bay-test-"));
    let server, port;
    const sockets = [];
    t.after(async () => {
      for (const ws of sockets) ws.terminate();
      if (server?.exitCode === null && !server.signalCode) {
        server.kill();
        await once(server, "exit");
      }
      await rm(dir, { recursive: true, force: true });
    });
    async function start() {
      server = spawn(process.execPath, ["server.js"], {
        env: { ...process.env, PORT: "0", BAY_SAVE_DIR: dir },
      });
      const [out] = await once(server.stdout, "data");
      port = String(out).match(/Ready on (\d+)/)[1];
    }
    async function connect() {
      const ws = new WebSocket("ws://127.0.0.1:" + port);
      sockets.push(ws);
      await once(ws, "open");
      return async (op, fields = {}) => {
        // A lobby broadcast for a different seat may arrive before this reply.
        return new Promise((resolve) => {
          function receive(raw) {
            const m = JSON.parse(raw);
            if (!m.error && ["start", "continueRoom"].includes(op) && !m.g)
              return;
            ws.off("message", receive);
            resolve(m);
          }
          ws.on("message", receive);
          ws.send(JSON.stringify({ op, ...fields }));
        });
      };
    }
    await start();
    const host = await connect(),
      guest = await connect();
    const a = await host("join", { name: "甲", mapId: "maple", seconds: 60 });
    const b = await guest("join", { name: "乙", code: a.code });
    await guest("prepare");
    const before = await host("start");
    assert.equal(before.g.mapId, "maple");
    assert(!JSON.stringify(before).includes(b.key));
    server.kill();
    await once(server, "exit");
    await start();
    const one = await connect(),
      two = await connect();
    assert(
      (await one("join", { name: "甲", code: a.code, key: "wrong" })).error,
    );
    const back = await one("join", { name: "甲", code: a.code, key: a.key });
    assert.equal(back.pausedDay, 1);
    assert.equal(back.g, null);
    const member = await two("join", { name: "乙", code: a.code, key: b.key });
    assert.equal(member.id, 1);
    assert((await two("continueRoom")).error);
    const restored = await one("continueRoom");
    assert.equal(restored.g.matchId, before.g.matchId);
    assert.equal(restored.g.mapId, "maple");
    assert.deepEqual(restored.g.boxes, before.g.boxes);
    assert(restored.left > 55000);
    const pause = await one("pauseRoom", { round: 1 });
    assert.equal(pause.pausedDay, 1);
    assert(!(await one("continueRoom")).pausedDay);
  },
);
