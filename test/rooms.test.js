import { roads } from "../public/city.js";
import { spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import test from "node:test";
import WebSocket from "ws";
import { setTimeout as wait } from "node:timers/promises";

test(
  "real room: six clients, private orders, reconnect, 40 rounds, extension and rematch",
  { timeout: 30000 },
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
      for (let i = 0; i < 400; i++) {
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
    for (let round = 1; round <= 40; round++) {
      for (const c of clients) {
        if (round === 1) c.send("direction", { round, n: roads[4].path[1] });
        c.send("roll", { round, n: round === 1 ? 5 : undefined });
        if (round === 1) c.send("order", { round, n: 4, k: 0 });
      }
      await until(() =>
        clients.every((c) => c.data.g?.players.every((p) => p.roll > 0)),
      );
      if (round === 1) {
        const old = clients[4];
        old.ws.terminate();
        await until(() => !host.data.seats[4].online);
        const back = await connect(4, host.data.code, old.data.key);
        assert.equal(back.data.g.players[4].orders[0], 4);
        assert.equal(host.data.g.players[4].orders, undefined);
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
        pending.forEach((c, i) => c.send("resume", { round, n: positions[i] }));
        await until(() =>
          pending.every(
            (c, i) => c.data.g?.players[c.data.id].pos !== positions[i],
          ),
        );
      }
      for (const c of clients) c.send("ready", { round });
      await until(() =>
        clients.every((c) =>
          round === 40 ? c.data.g?.over : c.data.g?.round === round + 1,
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
      assert.equal(host.data.g.firms[0].issued, 20);
    }
    host.send("extend", { round: 40 });
    await until(() =>
      clients.every((c) => c.data.g.round === 41 && c.data.g.limit === 50),
    );
    for (let round = 41; round <= 50; round++) {
      for (const c of clients) c.send("roll", { round });
      await until(() => clients.every((c) => c.data.g.players[c.data.id].roll));
      for (const c of clients) {
        while (c.data.g.players[c.data.id].remaining) {
          let n = c.data.g.players[c.data.id].pos;
          c.send("resume", { round, n });
          await until(() => c.data.g?.players[c.data.id].pos !== n);
        }
        c.send("ready", { round });
      }
      await until(() =>
        clients.every((c) =>
          round === 50 ? c.data.g.over : c.data.g.round === round + 1,
        ),
      );
    }
    host.send("finish", { round: 50 });
    await until(() => clients.every((c) => c.data.g.final));
    host.send("again");
    await until(() =>
      clients.every((c) => !c.data.g && c.data.seats.length === 6),
    );
  },
);
