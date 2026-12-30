import { spawn } from "node:child_process";
import { once } from "node:events";
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import WebSocket from "ws";
import { roads } from "../public/city.js";

test(
  "eight seats, simultaneous bids, paused room and targeted support synchronized to all clients",
  { timeout: 30000 },
  async (t) => {
    const temp = mkdtempSync(join(tmpdir(), "bay8-"));
    let proc, port;
    const clients = [];
    const start = async () => {
      proc = spawn(process.execPath, ["server.js"], {
        env: { ...process.env, BAY_SAVE_DIR: temp, PORT: "0" },
      });
      const [output] = await once(proc.stdout, "data");
      port = String(output).match(/Ready on (\d+)/)[1];
    };
    t.after(async () => {
      for (const c of clients) c.ws.terminate();
      if (proc && proc.exitCode === null && !proc.signalCode) {
        proc.kill();
        await once(proc, "exit");
      }
      rmSync(temp, { recursive: true, force: true });
    });
    async function until(check, label) {
      for (let i = 0; i < 1000; i++) {
        if (check()) return;
        await wait(10);
      }
      assert.fail(
        label +
          JSON.stringify(clients.map((c) => c.data?.error || c.data?.g?.round)),
      );
    }
    async function connect(i, code, key, capacity = 8) {
      const ws = new WebSocket("ws://127.0.0.1:" + port);
      const c = {
        ws,
        send: (op, data = {}) => ws.send(JSON.stringify({ op, ...data })),
      };
      clients[i] = c;
      ws.on("message", (raw) => (c.data = JSON.parse(raw)));
      await once(ws, "open");
      c.send("join", { name: "p" + i, code, key, capacity, seconds: 0 });
      await until(() => c.data, "join");
      return c;
    }
    await start();
    let host = await connect(0);
    const code = host.data.code;
    for (let i = 1; i < 8; i++) (await connect(i, code)).send("prepare");
    await until(
      () =>
        host.data.seats.length === 8 &&
        host.data.seats.slice(1).every((p) => p.ready),
      "prepare",
    );
    const extra = await connect(8, code);
    assert(!extra.data.key);
    extra.ws.terminate();
    clients.pop();
    host.send("start");
    await until(() => clients.every((c) => c.data.g), "start");
    const keys = clients.map((c) => c.data.key);
    assert.equal(new Set(host.data.g.players.map((p) => p.role)).size, 8);
    const site = roads[0].path[1];
    for (const c of clients) {
      c.send("direction", { round: 1, n: site });
      c.send("roll", { round: 1, n: 1 });
      c.send("buy", { round: 1 });
      c.send("ready", { round: 1 });
    }
    await until(
      () => clients.every((c) => c.data.g?.auctions[site]?.phase === "bid"),
      "sealed bid",
    );
    for (const [i, c] of clients.entries()) {
      const a = c.data.g.auctions[site];
      assert.equal(a.members.length, 8);
      c.send("bid", { round: 1, n: a.price + i * 100 });
    }
    await until(() => clients.every((c) => c.data.g?.round === 2), "day 2");
    assert(clients.every((c) => c.data.g.board[site].owner === 7));
    clients[7].ws.close();
    await once(clients[7].ws, "close");
    const last = await connect(7, code, keys[7]);
    assert.equal(last.data.id, 7);
    host.send("pauseRoom", { round: 2 });
    await until(() => clients.every((c) => c.data.pausedDay === 2), "pause");
    for (const c of clients) c.ws.terminate();
    proc.kill();
    await once(proc, "exit");
    // Jump straight to the weekly boundary in a disposable room instead of simulating 89 more days.
    const path = join(temp, code + ".json"),
      room = JSON.parse(readFileSync(path));
    room.g.round = 91;
    for (const p of room.g.players) {
      p.roll = 1;
      p.managed = true;
    }
    writeFileSync(path, JSON.stringify(room));
    await start();
    for (let i = 0; i < 8; i++) await connect(i, code, keys[i]);
    host = clients[0];
    host.send("continueRoom");
    await until(() => clients.every((c) => c.data.g?.round === 91), "restore");
    for (const c of clients) c.send("ready", { round: 91 });
    await until(() => clients.every((c) => c.data.g?.round === 92), "report");
    const s = host.data.g.paper.support;
    assert.equal(s.cash, 800);
    assert.equal(s.count, 2);
    for (const c of clients) assert.deepEqual(c.data.g.paper.support, s);
    assert.equal(
      clients[s.receiver].data.g.players[s.receiver].weeklyIncome.grant,
      800,
    );
  },
);
