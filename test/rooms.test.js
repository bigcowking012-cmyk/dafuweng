import { purchaseOpen, upgradeOpen } from "../public/game.js";
import { resting } from "../public/stays.js";
import { exits, roads } from "../public/city.js";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import test from "node:test";
import WebSocket from "ws";
import { setTimeout as wait } from "node:timers/promises";

test(
  "real room: six clients, private trade receipts, reconnect, 300 rounds, 50-day extension and rematch",
  { timeout: 120000 },
  async (t) => {
    const proc = spawn(process.execPath, ["server.js"], {
      env: { ...process.env, PORT: "0" },
    });
    const clients = [];
    t.after(() => {
      for (const c of clients) c.ws.terminate();
      proc.kill();
    });
    const [output] = await once(proc.stdout, "data");
    const port = String(output).match(/Ready on (\d+)/)[1];
    async function until(check) {
      // A vacant-land public auction has its own 5s preview and three 5s calls.
      for (let i = 0; i < 400; i++) {
        if (clients.some((c) => c.data?.g?.sale)) i = 0;
        if (check()) return;
        await wait(5);
      }
      assert.fail("room did not reach expected state");
    }
    async function connect(i, code, key) {
      const ws = new WebSocket("ws://127.0.0.1:" + port);
      const c = {
        ws,
        send: (op, data = {}) => ws.send(JSON.stringify({ op, ...data })),
      };
      clients[i] = c;
      ws.on("message", (raw) => {
        c.data = JSON.parse(raw);
      });
      await once(ws, "open");
      c.send("join", { name: "p" + i, seconds: 30, code, key });
      await until(() => c.data?.key);
      return c;
    }
    const host = await connect(0);
    for (let i = 1; i < 6; i++)
      (await connect(i, host.data.code)).send("prepare");
    await until(
      () =>
        host.data.seats.length === 6 &&
        host.data.seats.slice(1).every((p) => p.ready),
    );
    host.send("start");
    await until(() => clients.every((c) => c.data.g));
    assert(
      clients.every((c) => c.data.limit === 300 && c.data.g.limit === 300),
    );
    for (let round = 1; round <= 350; round++) {
      for (const c of clients) {
        if (resting(c.data.g, c.data.g.players[c.data.id])) continue;
        if (round === 1) c.send("direction", { round, n: roads[4].path[1] });
        c.send("roll", { round, n: round === 1 ? 5 : undefined });
        if (round === 1)
          c.send("factoryTrade", {
            round,
            n: 2,
            k: 0,
            price: c.data.g.firms[0].price,
            serial: 1,
          });
      }
      await until(() =>
        clients.every((c) =>
          c.data.g?.players.every((p) => p.roll > 0 || resting(c.data.g, p)),
        ),
      );
      if (round === 1) {
        const old = clients[4];
        old.ws.terminate();
        await until(() => !host.data.seats[4].online);
        const back = await connect(4, host.data.code, old.data.key);
        assert.equal(back.data.g.players[4].factoryUsed, 2);
        assert.equal(host.data.g.players[4].factoryUsed, undefined);
      }
      for (
        let tries = 0;
        clients.some((c, i) => c.data.g.players[i].remaining);
        tries++
      ) {
        assert(tries < 5);
        const pending = clients.filter(
          (c) => c.data.g.players[c.data.id].remaining,
        );
        const positions = pending.map((c) => c.data.g.players[c.data.id].pos);
        const visits = pending.map((c) => c.data.g.players[c.data.id].visit);
        pending.forEach((c, i) => {
          const p = c.data.g.players[c.data.id];
          if (p.visit === "navigate")
            c.send("navigate", { round, k: p.pos, n: exits(p)[0] });
          else c.send("resume", { round, n: positions[i] });
        });
        await until(() =>
          pending.every(
            (c, i) =>
              c.data.g?.players[c.data.id].pos !== positions[i] ||
              c.data.g?.players[c.data.id].visit !== visits[i],
          ),
        );
      }
      for (const c of clients) {
        const me = () => c.data.g.players[c.data.id];
        const { pos } = me();
        if (purchaseOpen(c.data.g, me())) {
          c.send("decline", { round, k: pos });
          await until(() => me().declined);
        }
        if (me().rentDue) {
          c.send("rent", { round, n: 0 });
          await until(() => !me().rentDue);
        }
        if (me().landingReceipt)
          c.send("readLanding", { round, n: me().landingReceipt });
        if (me().visit === "bank")
          c.send("leaveBank", { round, n: me().bankSerial });
        if (["market", "stock"].includes(me().visit))
          c.send("leaveExchange", { round, n: pos, k: me().visit });
        if (upgradeOpen(c.data.g, me()))
          c.send("decline", { round, k: pos });
        c.send("ready", { round });
      }
      await until(() =>
        clients.every((c) =>
          round === 300 || round === 350
            ? c.data.g?.over
            : c.data.g?.round === round + 1,
        ),
      );
      const state = (c) =>
        c.data.g.players.map(({ pos, cash, bank, hold }) => ({
          pos,
          cash,
          bank,
          hold,
        }));
      for (const c of clients) assert.deepEqual(state(c), state(host));
      const original = host.data.g.firms.find((f) => f.id === 0);
      if (original) assert.equal(original.issued, 12);
      else assert(host.data.g.players.every((p) => !p.hold[0]));
      if (round === 300) {
        host.send("extend", { round });
        await until(() =>
          clients.every(
            (c) => c.data.g.round === 301 && c.data.g.limit === 350,
          ),
        );
      }
    }
    host.send("finish", { round: 350 });
    await until(() => clients.every((c) => c.data.g.final));
    host.send("again");
    await until(() =>
      clients.every((c) => !c.data.g && c.data.seats.length === 6),
    );
  },
);
