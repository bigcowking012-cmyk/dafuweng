import { test } from "node:test";
import assert from "node:assert/strict";
import { game, act, expire, settle, view, worth } from "../public/game.js";
import {
  neighbors,
  walk,
  tiles,
  exits,
  fee,
  rent,
  land,
  businesses,
} from "../public/city.js";
const send = (g, i, op, n, k, now = 0) =>
  act(g, g.players[i], { op, n, k, round: g.round }, now);
const to = (x, y) => tiles.findIndex((t) => t.x === x && t.y === y);
const east = to(7, 5),
  mall = to(9, 5);
function setup() {
  const g = game(["a", "b", "c"]);
  for (const p of g.players) assert(send(g, p.id, "direction", east));
  return g;
}
test("all 124 spaces connected, 20 four-plot streets, 8 independent landmarks", () => {
  const seen = new Set([0]);
  for (const i of seen) neighbors[i].forEach((j) => seen.add(j));
  assert.equal(seen.size, 124);
  const g = setup();
  for (const [i, s] of g.streets.entries())
    assert.equal(tiles.filter((t) => t.street === i).length, s.big ? 1 : 4);
  assert.equal(tiles.filter((t) => t.big).length, 8);
  assert.equal(neighbors.filter((n) => n.length > 2).length, 12);
});
test("fork on landing offers forward exits; mid-route fork never reverses", () => {
  const g = setup(),
    p = g.players[0];
  send(g, 0, "roll", 6);
  assert.equal(p.pos, to(12, 5));
  assert.equal(exits(p).length, 3);
  assert(!send(g, 0, "direction", p.from));
  assert(send(g, 0, "direction", to(12, 6)));
  assert.equal(walk(p, 1)[0], to(12, 6));
  const q = g.players[1];
  const route = walk(q, 7);
  assert.equal(route[5], to(12, 5));
  assert.notEqual(route[6], route[4]);
});
test("5s exclusive window, blinded bids, immediate refund and instant rent only to later arrivals", () => {
  const g = setup();
  send(g, 0, "roll", 1);
  send(g, 1, "roll", 1);
  const base = g.board[east].price;
  assert(send(g, 0, "buy"));
  assert(!send(g, 0, "buy"));
  assert.equal(g.players[0].cash, 6500 - base);
  assert.equal(worth(g, g.players[0]), 11000);
  assert(send(g, 1, "buy", null, null, 4999));
  assert(!send(g, 1, "bid", base + 300));
  expire(g, 5000);
  assert.equal(g.auctions[east].end, 15000);
  assert(send(g, 1, "bid", base + 300, null, 5001));
  assert(!send(g, 1, "bid", base + 400, null, 5002));
  assert(!send(g, 1, "transfer", 6500 - base, null, 5002));
  assert.deepEqual(view(g, 0).auctions[east].offers, {});
  assert(send(g, 0, "bid", base, null, 6000));
  expire(g, 6000);
  assert.equal(g.board[east].owner, 1);
  assert.equal(g.players[0].cash, 6500);
  assert.equal(g.players[1].cash, 6500 - base - 300);
  send(g, 2, "roll", 1);
  const charged = rent(g.board[east], g);
  assert.equal(g.players[2].cash, 6500 - charged);
  settle(g);
  assert.equal(g.players[2].cash, 6500 - charged);
});
test("late bids rejected; no round-end settlement until finished; tie produces one winner", () => {
  const g = setup();
  for (const p of g.players) {
    send(g, p.id, "roll", 1);
    send(g, p.id, "buy");
    send(g, p.id, "ready");
  }
  settle(g);
  assert.equal(g.round, 1);
  expire(g, 5001);
  assert(!send(g, 0, "bid", 2500, null, 15000));
  expire(g, 15000);
  const t = g.board[east];
  assert(t.owner >= 0);
  assert.equal(
    g.players.reduce((s, p) => s + p.cash, 0),
    19500 - t.price,
  );
});
test("same owner, nonadjacent rent, no leakage into another street or independent large plot", () => {
  const g = setup(),
    [t, u, v, w] = g.board.filter((x) => x.street === 7);
  for (const a of [t, u, v, w, g.board[mall]]) a.owner = 1;
  u.owner = 0;
  v.lv = 2;
  w.lv = 3;
  assert.equal(rent(t, g), fee(t) + Math.round((fee(v) + fee(w)) / 2));
  assert.equal(rent(u, g), fee(u));
});
test("each large business triggers only on landing, no periodic payments or production", () => {
  for (let k = 0; k < businesses.length; k++) {
    const g = setup(),
      [a, b, c] = g.players;
    assert(send(g, 0, "roll", 3));
    assert(send(g, 0, "buy", 0, k));
    expire(g, 5000);
    const start = a.cash;
    send(g, 1, "roll", 4);
    assert.equal(a.cash, start);
    send(g, 2, "roll", 3);
    assert.equal(a.cash, start + (k === 2 ? 0 : fee(g.board[mall])));
    if (k === 3)
      assert.equal(
        c.cards.reduce((n, v) => n + v, 0),
        1,
      );
    const amounts = g.players.map((p) => [p.cash, ...p.cards]);
    settle(g);
    assert.deepEqual(
      g.players.map((p) => [p.cash, ...p.cards]),
      amounts,
    );
  }
});
test("builder upgrades only a visitor’s eligible home within its district and waives the fee otherwise", () => {
  const g = setup();
  const t = g.board[mall];
  Object.assign(t, { kind: 2, owner: 1, lv: 1 });
  g.board[east].owner = 0;
  g.board[east].lv = 5;
  const other = g.board[to(5, 5)];
  other.owner = 0;
  const p = g.players[0];
  p.pos = mall;
  land(g, p);
  assert.equal(p.cash, 6500);
  g.board[east].lv = 0;
  land(g, p);
  assert.equal(g.board[east].lv, 1);
  assert.equal(other.lv, 0);
  assert.equal(p.cash, 5950);
  assert.equal(g.players[1].cash, 7050);
});
test("owner pays for research, may rebuild once, cannot place a lab on residential lot", () => {
  const g = setup(),
    p = g.players[0];
  Object.assign(g.board[mall], { kind: 3, owner: 0, lv: 1 });
  send(g, 0, "roll", 3);
  assert.equal(p.cash, 6120);
  assert(send(g, 0, "build", 0, 4));
  assert(!send(g, 0, "build", 0, 5));
  assert.equal(g.board[mall].kind, 4);
  const q = g.players[1];
  g.board[east].owner = 1;
  send(g, 1, "roll", 1);
  send(g, 1, "build", 0, 3);
  assert.equal(g.board[east].kind, -1);
});
