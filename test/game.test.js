import { fixedFunds as game } from "../fixtures/funds.js";
import { factoryQuote, factoryTrade, enterMarket } from "../public/economy.js";
import { roads } from "../public/city.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  settle,
  held,
  capacity,
  view,
  bot,
  expire,
  worth,
} from "../public/game.js";

function crowd() {
  return game(["A", "B", "C", "D", "E", "F"]);
}
const action = (g, i, op, n, k = 0) =>
  act(g, g.players[i], {
    round: g.round,
    op,
    n,
    k,
    ...factoryQuote(g.players[i], g.firms[k]),
  });
function arrive(g, i) {
  assert(action(g, i, "direction", roads[4].path[1]));
  assert(action(g, i, "roll", 2));
  assert(action(g, i, "decline", 0, g.players[i].pos));
}
test("last factory request is refused in full when all shares are sold", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const g = crowd(),
    f = g.firms[0];
  for (const p of g.players) {
    arrive(g, p.id);
    assert.equal(action(g, p.id, "factoryTrade", 4), p.id < 5);
  }
  assert.equal(view(g, 1).players[0].fills, undefined);
  assert.equal(view(g, 2).players[0].bid, undefined);
  const price = f.price;
  settle(g);
  assert.equal(held(g, 0), 20);
  assert.equal(f.issued, 20);
  assert.equal(capacity(f), 98);
  for (const p of g.players) {
    assert.equal(p.hold[0] || 0, p.id < 5 ? 4 : 0);
    assert.equal(p.bank, 12000 - price * (p.hold[0] || 0));
  }
});
test("redeem with 5% fee, recycle first, no dilution or repeat expansion", () => {
  const g = crowd(),
    f = g.firms[0],
    p = g.players[0];
  for (const i of [0, 1, 2]) arrive(g, i);
  action(g, 0, "factoryTrade", 4);
  enterMarket(p);
  const size = capacity(f);
  assert(!action(g, 0, "factoryTrade", -5));
  action(g, 0, "factoryTrade", -2);
  assert.equal(p.bank, 12000 - 4 * f.price + 2 * f.price * 0.95);
  action(g, 1, "factoryTrade", 2);
  assert.equal(capacity(f), size);
  assert.equal(p.hold[0], 2);
  action(g, 2, "factoryTrade", 2);
  assert.equal(f.issued, 6);
  assert.equal(p.hold[0], 2);
});
test("one roll per round, confirmed trades are final and stale requests are ignored", () => {
  const g = crowd();
  assert(!action(g, 0, "factoryTrade", 6));
  arrive(g, 0);
  assert(!action(g, 0, "roll"));
  assert(!action(g, 0, "factoryTrade", 100));
  assert(!action(g, 0, "factoryTrade", 5));
  assert(action(g, 0, "factoryTrade", 4));
  assert(!action(g, 0, "transfer", -10000));
  assert(action(g, 0, "leaveExchange", g.players[0].pos, "market"));
  assert(action(g, 0, "ready"));
  assert(!action(g, 0, "factoryTrade", 0));
  settle(g);
  assert(!act(g, g.players[0], { round: 1, op: "roll" }));
});
test("300 rounds with 6 players including timeout, assets finite, no extra settlement", () => {
  const g = crowd();
  for (let i = 0; i < 300; i++) {
    g.players.slice(1).forEach((p) => bot(g, p));
    expire(g, Date.now() + 30000);
    settle(g);
    if (g.sale) {
      while (g.sale) expire(g, g.sale.next);
      settle(g);
    }
    for (const f of g.firms)
      assert(held(g, f.id) <= f.issued && f.issued <= 20);
    for (const p of g.players) assert(Number.isFinite(worth(g, p)));
  }
  assert.equal(g.round, 300);
  assert(g.over);
  const final = structuredClone(g);
  settle(g);
  assert.deepEqual(g, final);
});
