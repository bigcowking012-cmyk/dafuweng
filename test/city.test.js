import { test } from "node:test";
import assert from "node:assert/strict";
import {
  game,
  act,
  expire,
  settle,
  view,
  worth,
  purchaseOpen,
} from "../public/game.js";
import {
  neighbors,
  roads,
  arrow,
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
const east = roads[0].path[1],
  mall = roads[0].path[5];
function setup() {
  const g = game(["a", "b", "c"]);
  for (const p of g.players) assert(send(g, p.id, "direction", east));
  return g;
}
test("one ring, two shortcuts, four three-way junctions and no hidden edges", () => {
  const seen = new Set([0]);
  for (const i of seen)
    for (const j of neighbors[i]) {
      assert(neighbors[j].includes(i));
      seen.add(j);
    }
  assert.equal(tiles.length, 124);
  assert.equal(seen.size, 124);
  assert.deepEqual(
    roads.map((r) => r.path.length - 1),
    [25, 25, 25, 25, 13, 13],
  );
  assert.equal(neighbors.filter((a) => a.length === 3).length, 4);
  assert.equal(neighbors.filter((a) => a.length === 2).length, 120);
  for (const [i, t] of tiles.entries()) {
    const p = { pos: i, from: null };
    const next = exits(p);
    if (next.length === 3)
      assert.equal(new Set(next.map((j) => arrow(i, j))).size, 3);
    for (const u of tiles.slice(i + 1))
      assert(
        Math.max(Math.abs(t.x - u.x), Math.abs(t.y - u.y)) >
          (t.big || u.big ? 1.38 : 1.03),
      );
  }
});
test("20 continuous residential streets and 8 single-stop sites separated by public spaces", () => {
  const g = setup();
  for (const d of [0, 1, 2, 3]) {
    const groups = g.streets.flatMap((s, i) =>
      s.d === d ? [tiles.flatMap((t, j) => (t.street === i ? [j] : []))] : [],
    );
    assert.deepEqual(groups.map((a) => a.length).sort(), [1, 1, 3, 4, 4, 4, 5]);
    for (const group of groups) {
      if (group.length === 1) {
        assert(tiles[group[0]].big);
        assert.deepEqual(neighbors[group[0]].map((i) => tiles[i].base).sort(), [
          "park",
          "plaza",
        ]);
      } else {
        for (let i = 1; i < group.length; i++)
          assert(neighbors[group[i]].includes(group[i - 1]));
      }
    }
  }
});
test("landing at a junction offers forward exits only, passing it never reverses", () => {
  const g = setup(),
    p = g.players[0],
    q = g.players[1];
  const { path } = roads[4];
  for (const actor of [p, q]) {
    Object.assign(actor, {
      pos: path.at(-4),
      from: path.at(-5),
      direction: null,
    });
  }
  send(g, 0, "roll", 3);
  assert.equal(p.pos, 1);
  assert.equal(exits(p).length, 2);
  assert(!send(g, 0, "direction", p.from));
  const onward = roads[1].path[1];
  assert(send(g, 0, "direction", onward));
  assert.equal(walk(p, 1)[0], onward);
  const route = walk(q, 4);
  assert.equal(route[2], 1);
  assert.notEqual(route[3], route[1]);
});
test("public dice match actual travel, bonus is separate and a reroll is rejected", () => {
  const g = setup();
  for (const [i, n] of [undefined, 5, 7].entries()) {
    const p = g.players[i];
    p.cards[1] = 1;
    p.bonus = 2;
    assert(send(g, i, "roll", n));
    const dice = view(g, (i + 1) % 3).players[i].dice;
    assert.equal(dice.length, n === 7 ? 2 : 1);
    assert(dice.every((x) => Number.isInteger(x) && x >= 1 && x <= 6));
    if (n === 5) assert.deepEqual(dice, [5]);
    assert.equal(p.roll, dice.reduce((a, b) => a + b) + (n == null ? 2 : 0));
    assert.equal(p.route.length, p.roll);
    assert(!send(g, i, "roll", n));
    assert.equal(p.bonus, n == null ? 0 : 2);
  }
  settle(g);
  assert(g.players.every((p) => !p.dice.length && !p.roll));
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
    [t, u, v, w] = g.board.filter((x) => x.street === 3);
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
    assert(send(g, 0, "roll", 5));
    assert(send(g, 0, "buy", 0, k));
    expire(g, 5000);
    const start = a.cash;
    send(g, 1, "roll", 6);
    assert.equal(a.cash, start);
    send(g, 2, "roll", 5);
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
  const other = g.board[roads[0].path.at(-2)];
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
  send(g, 0, "roll", 5);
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
test("prompts follow the exact landing, cash check, action lock and join deadline", () => {
  const g = setup(),
    [a, b, c] = g.players;
  assert(!purchaseOpen(g, a, 0));
  send(g, 2, "roll", 4);
  assert(!purchaseOpen(g, c, 0));
  send(g, 0, "roll", 1);
  send(g, 1, "roll", 1);
  b.cash = 0;
  assert(purchaseOpen(g, b, 0));
  assert(!send(g, 1, "buy"));
  assert.equal(b.cash, 0);
  assert(send(g, 0, "buy"));
  assert(!purchaseOpen(g, a, 1));
  assert(purchaseOpen(g, b, 4999));
  assert(!purchaseOpen(g, b, 5000));
  expire(g, 5000);
  assert(!purchaseOpen(g, b, 5001));
  const other = setup();
  send(other, 0, "roll", 5);
  assert(purchaseOpen(other, other.players[0], 0));
  send(other, 0, "ready");
  assert(!purchaseOpen(other, other.players[0], 1));
});
