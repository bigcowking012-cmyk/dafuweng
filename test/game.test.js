import test from "node:test";
import assert from "node:assert/strict";
import {
  game,
  act,
  settle,
  held,
  capacity,
  view,
  trade,
  bot,
  worth,
} from "../public/game.js";

function crowd() {
  return game(["A", "B", "C", "D", "E", "F"]);
}
const action = (g, i, op, n, k = 0) =>
  act(g, g.players[i], { round: g.round, op, n, k });
function fill(g, k = 0) {
  trade(
    g,
    k,
    g.players.map(() => []),
  );
  for (const p of g.players) p.orders = {};
}
test("6 players request 24 lots: no allocation exceeds the cap, each gets 3 or 4", () => {
  const g = crowd(),
    f = g.firms[0];
  for (const p of g.players) assert(action(g, p.id, "order", 4));
  assert.equal(view(g, 1).players[0].orders, undefined);
  assert.equal(view(g, 2).players[0].bid, undefined);
  const price = f.price;
  settle(g);
  assert.equal(held(g, 0), 20);
  assert.equal(f.issued, 20);
  assert.equal(capacity(f), 196);
  for (const p of g.players) {
    assert([3, 4].includes(p.hold[0]));
    assert.equal(p.bank, 4500 - price * p.hold[0]);
  }
});
test("redeem with 5% fee, recycle first, no dilution or repeat expansion", () => {
  const g = crowd(),
    f = g.firms[0],
    p = g.players[0];
  action(g, 0, "order", 4);
  fill(g);
  const size = capacity(f);
  assert(!action(g, 0, "order", -5));
  action(g, 0, "order", -2);
  fill(g);
  assert.equal(p.bank, 4500 - 4 * f.price + 2 * f.price * 0.95);
  action(g, 1, "order", 2);
  fill(g);
  assert.equal(capacity(f), size);
  assert.equal(p.hold[0], 2);
  action(g, 2, "order", 2);
  fill(g);
  assert.equal(f.issued, 6);
  assert.equal(p.hold[0], 2);
});
test("simultaneous auction: highest wins, no immediate rent, lone bidder pays list", () => {
  const g = crowd();
  for (const p of g.players) {
    p.pos = 1;
    p.roll = 1;
  }
  action(g, 0, "bid", 1500);
  action(g, 1, "bid", 1900);
  settle(g);
  assert.equal(g.board[1].owner, 1);
  assert.equal(g.players[0].cash, 6500);
  assert.equal(g.players[1].cash, 4600);
  const cost = g.board[2].price;
  for (const p of g.players) {
    p.pos = 2;
    p.roll = 1;
  }
  action(g, 0, "bid", 2500);
  settle(g);
  assert.equal(g.players[0].cash, 6500 - cost);
});
test("one roll per round, confirmed money is reserved and stale requests are ignored", () => {
  const g = crowd();
  assert(action(g, 0, "roll"));
  assert(!action(g, 0, "roll"));
  assert(!action(g, 0, "order", 100));
  assert(action(g, 0, "order", 8));
  assert(!action(g, 0, "transfer", -1000));
  assert(action(g, 0, "ready"));
  assert(!action(g, 0, "order", 0));
  settle(g);
  assert(!act(g, g.players[0], { round: 1, op: "roll" }));
});
test("20 rounds with 6 players including timeout, assets finite, no extra settlement", () => {
  const g = crowd();
  for (let i = 0; i < 20; i++) {
    g.players.slice(1).forEach((p) => bot(g, p));
    settle(g);
    for (const [k, f] of g.firms.entries())
      assert(held(g, k) <= f.issued && f.issued <= 20);
    for (const p of g.players) assert(Number.isFinite(worth(g, p)));
  }
  assert(g.over);
  const final = structuredClone(g);
  settle(g);
  assert.deepEqual(g, final);
});
