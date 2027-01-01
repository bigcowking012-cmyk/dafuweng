import { fixedFunds as game } from "../fixtures/funds.js";
import { setupGame as realGame } from "../public/game.js";
import { discount } from "../public/deck.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  act,
  expire,
  settle,
  view,
  worth,
  purchaseOpen,
  upgradeOpen,
  market,
} from "../public/game.js";
import {
  neighbors,
  parcel,
  roads,
  arrow,
  walk,
  tiles,
  exits,
  fee,
  rent,
  land,
  businesses,
  deliver,
} from "../public/city.js";
const send = (g, i, op, n, k, now = 0) => {
  const p = g.players[i],
    ok = act(g, p, { op, n, k, round: g.round }, now);
  if (ok && op === "roll" && p.visit === "bank" && p.remaining) {
    assert.equal(p.pos, 5);
    assert.equal(p.remaining, p.roll - 2);
    return act(g, p, { op: "resume", n: p.pos, round: g.round }, now);
  }
  return ok;
};
const east = roads[0].path[1],
  mall = roads[0].path[5];
function setup() {
  const g = game(["a", "b", "c"]);
  g.boxes = [];
  for (const p of g.players) assert(send(g, p.id, "direction", east));
  return g;
}
test("one ring, three shortcuts, four junctions and no hidden edges", () => {
  const seen = new Set([0]);
  for (const i of seen)
    for (const j of neighbors[i]) {
      assert(neighbors[j].includes(i));
      seen.add(j);
    }
  assert.equal(tiles.length, 138);
  assert.equal(seen.size, 138);
  assert.deepEqual(
    roads.map((r) => r.path.length - 1),
    [26, 26, 26, 26, 11, 11, 15],
  );
  assert.equal(neighbors.filter((a) => a.length === 3).length, 2);
  assert.equal(neighbors.filter((a) => a.length === 2).length, 134);
  for (const [i, t] of tiles.entries()) {
    const p = { pos: i, from: null };
    const next = exits(p);
    if (next.length >= 3)
      assert.equal(new Set(next.map((j) => arrow(i, j))).size, next.length);
    for (const u of tiles.slice(i + 1))
      assert(Math.max(Math.abs(t.x - u.x), Math.abs(t.y - u.y)) > 0.9);
    if (t.plot)
      for (const u of tiles) {
        const a = t.plot,
          b = u.plot;
        assert(
          Math.abs(a.x - u.x) > a.w / 2 + 0.43 ||
            Math.abs(a.y - u.y) > a.h / 2 + 0.43,
        );
        if (b && t !== u)
          assert(
            Math.abs(a.x - b.x) > (a.w + b.w) / 2 ||
              Math.abs(a.y - b.y) > (a.h + b.h) / 2,
          );
      }
  }
});
test("20 continuous residential streets and 8 ring two-stop sites separated by public spaces", () => {
  const g = setup();
  for (const d of [0, 1, 2, 3]) {
    const groups = g.streets
      .slice(0, 28)
      .flatMap((s, i) =>
        s.d === d ? [tiles.flatMap((t, j) => (t.street === i ? [j] : []))] : [],
      );
    assert.deepEqual(groups.map((a) => a.length).sort(), [1, 1, 3, 4, 4, 4, 5]);
    for (const group of groups) {
      if (group.length === 1) {
        assert(tiles[group[0]].big);
        const pair = tiles.flatMap((t, i) =>
          t.parcel === group[0] ? [i] : [],
        );
        assert.equal(pair.length, 2);
        assert(neighbors[pair[0]].includes(pair[1]));
        const stops = pair.flatMap((i) =>
          neighbors[i].filter((j) => !pair.includes(j)),
        );
        const other = stops.some((j) => j === 18 || j === 63)
          ? "charge"
          : pair.includes(mall)
            ? "shop"
            : stops.includes(52)
              ? "school"
              : "plaza";
        assert.deepEqual(
          stops.map((j) => tiles[j].base).sort(),
          ["park", other].sort(),
        );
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
    assert.equal(p.route.length + (p.segmentStart === 5 ? 2 : 0), p.roll);
    assert(!send(g, i, "roll", n));
    assert.equal(p.bonus, n == null ? 0 : 2);
  }
  settle(g);
  assert(g.players.every((p) => !p.dice.length && !p.roll));
});
test("10s exclusive window, blinded bids, immediate refund and instant rent only to later arrivals", () => {
  const g = setup();
  send(g, 0, "roll", 1);
  send(g, 1, "roll", 1);
  const base = g.board[east].price;
  assert(send(g, 0, "buy"));
  assert(!send(g, 0, "buy"));
  assert.equal(g.players[0].cash, 15000 - base);
  assert.equal(worth(g, g.players[0]), 27000);
  assert(send(g, 1, "buy", null, null, 9999));
  assert(!send(g, 1, "bid", base + 300));
  expire(g, 10000);
  assert.equal(g.auctions[east].phase, "prepare");
  expire(g, 15000);
  assert.equal(g.auctions[east].end, 35000);
  assert(send(g, 1, "bid", base + 300, null, 15001));
  assert(!send(g, 1, "bid", base + 400, null, 15002));
  assert(!send(g, 1, "transfer", 15000 - base, null, 15002));
  assert.deepEqual(view(g, 0).auctions[east].offers, {});
  assert(send(g, 0, "bid", base, null, 16000));
  expire(g, 16000);
  assert.equal(g.board[east].owner, 1);
  assert.equal(g.players[0].cash, 15000);
  assert.equal(g.players[1].cash, 15000 - base - 300);
  send(g, 2, "roll", 1);
  const charged = rent(g.board[east], g);
  assert.equal(g.players[2].cash, 15000 - charged);
  settle(g);
  assert.equal(g.players[2].cash, 15000 - charged);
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
  expire(g, 10001);
  assert(!send(g, 0, "bid", 2500, null, 35000));
  expire(g, 35000);
  const t = g.board[east];
  assert(t.owner >= 0);
  assert.equal(
    g.players.reduce((s, p) => s + p.cash, 0),
    45000 - t.price,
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
test("each large business triggers only on landing, no periodic payments or production", (test) => {
  test.mock.method(Math, "random", () => 0.5);
  for (let k = 0; k < businesses.length; k++) {
    const g = setup(),
      [a, b, c] = g.players;
    assert(send(g, 0, "roll", 5));
    assert(send(g, 0, "buy", 0, k));
    expire(g, 10000);
    const site = g.board[mall];
    assert.equal(site.lv, 0);
    assert.equal(fee(site), 0);
    const before = a.cash;
    send(g, 1, "roll", 6);
    assert.equal(b.cash, 15000);
    assert.equal(a.cash, before);
    assert.deepEqual(b.cards, [0, 0, 0]);
    site.lv = 1;
    site.kind = k;
    b.pos = roads[0].path[4];
    b.from = roads[0].path[3];
    b.roll = 0;
    b.cards[0] = 1;
    const start = a.bank;
    send(g, 1, "roll", 3);
    assert.equal(a.bank, start);
    send(g, 2, "roll", 5);
    assert.equal(a.bank, start + [300, 302, 0, 390, 290, 500, 520][k]);
    if (k === 3)
      assert.equal(
        c.cards.reduce((n, v) => n + v, 0),
        1,
      );
    const amounts = g.players.map((p) => [p.cash, p.bank, ...p.cards]);
    settle(g);
    assert.deepEqual(
      g.players.map((p) => [p.cash, p.bank, ...p.cards]),
      amounts,
    );
  }
});
test("builder defers an upgrade across districts and waives the fee without a project", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.71);
  const g = setup();
  const t = g.board[mall];
  Object.assign(t, { kind: 2, owner: 1, lv: 1 });
  g.board[east].owner = 0;
  g.board[east].lv = 5;
  const other = g.board[roads[0].path.at(-2)];
  other.owner = -1;
  const p = g.players[0];
  p.pos = mall;
  land(g, p);
  assert.equal(p.cash, 15000);
  other.owner = 0;
  land(g, p);
  assert.deepEqual(p.jobs, [6]);
  assert.equal(other.lv, 0);
  g.round = 6;
  deliver(g, p);
  assert.equal(other.lv, 1);
  assert.equal(p.cash, 14300);
  assert.equal(g.players[1].bank, 12550);
});
test("owner pays for research, cannot directly rebuild, cannot place a lab on residential lot", () => {
  const g = setup(),
    p = g.players[0];
  Object.assign(g.board[mall], { kind: 3, owner: 0, lv: 1 });
  send(g, 0, "roll", 5);
  assert.equal(p.bank, 12000 - 40 * p.serviceNotice.die);
  assert(!send(g, 0, "build"));
  assert(send(g, 0, "readLanding", p.landingReceipt));
  assert(!send(g, 0, "build", 0, 4));
  assert(!send(g, 0, "build", 0, 5));
  assert.equal(g.board[mall].kind, 3);
  assert(send(g, 0, "build"));
  assert.equal(g.board[mall].lv, 2);
  assert.equal(p.bank, 12000 - 40 * p.serviceNotice.die);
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
  assert(purchaseOpen(g, b, 9999));
  assert(!purchaseOpen(g, b, 10000));
  expire(g, 10000);
  assert(!purchaseOpen(g, b, 10001));
  const other = setup();
  send(other, 0, "roll", 5);
  assert(purchaseOpen(other, other.players[0], 0));
  assert(!send(other, 0, "ready"));
  assert(send(other, 0, "decline", 0, other.players[0].pos));
  assert(send(other, 0, "ready"));
  assert(!purchaseOpen(other, other.players[0], 1));
});
test("both frontages share one sale, receipt, inactive vacant site, upgrade and fee", () => {
  const g = setup(),
    [a, b, c] = g.players,
    t = g.board[mall],
    initial = market(g);
  send(g, 0, "roll", 5);
  send(g, 1, "roll", 6);
  assert.notEqual(a.pos, b.pos);
  assert.equal(parcel(a.pos), parcel(b.pos));
  assert(send(g, 0, "buy", 0, 3));
  assert(send(g, 1, "buy", 0, 0, 9000));
  assert.equal(Object.keys(g.auctions).length, 1);
  assert.equal(worth(g, b), 27000);
  assert.equal(g.auctions[mall].end, 10000);
  expire(g, 10000);
  assert.equal(g.auctions[mall].phase, "prepare");
  expire(g, 15000);
  assert.equal(g.auctions[mall].end, 35000);
  assert(send(g, 0, "bid", t.price + 200, null, 16000));
  assert(send(g, 1, "bid", t.price, null, 16000));
  expire(g, 16001);
  assert.equal(t.lv, 0);
  assert.equal(t.kind, -1);
  assert.equal(t.owner, 0);
  assert.equal(worth(g, a), 26800);
  assert.equal(b.cash, 15000);
  assert.equal(a.receipts[0].price - t.price, 200);
  assert(a.receipts[0].won);
  assert.equal(b.receipts[0].base, t.price);
  assert(!b.receipts[0].won);
  assert.equal(view(g, 2).players[0].receipts, undefined);
  assert.equal(c.receipts.length, 0);
  assert.deepEqual(market(g), initial);
  assert(!upgradeOpen(g, a));
  send(g, 2, "roll", 6);
  assert.equal(c.cash, 15000);
  const before = a.cash;
  land(g, a);
  assert.equal(a.cash, before);
  settle(g);
  assert.equal(a.receipts.length, 1);
  a.cards[0] = 1;
  send(g, 0, "roll", 1);
  assert.equal(a.pos, b.pos);
  assert(upgradeOpen(g, a));
  assert.equal(a.cash, before);
  assert(!send(g, 0, "build"));
  assert(!send(g, 0, "build", 0, 7));
  assert(send(g, 0, "build", 0, 3));
  assert.equal(a.cash, before - 2100);
  assert.equal(t.lv, 1);
  assert(!send(g, 0, "build"));
  for (const pos of [mall, b.pos]) {
    c.pos = pos;
    const start = c.cash;
    land(g, c);
    assert.equal(c.cash, start - c.serviceNotice.paid);
  }
});
test("upgrade eligibility excludes full and managed properties, lack of cash costs nothing", () => {
  for (const [pos, max, step] of [
    [east, 5, 1],
    [mall, 5, 6],
  ]) {
    const g = setup(),
      p = g.players[0],
      t = g.board[pos];
    t.owner = 0;
    if (t.big) t.kind = 0;
    send(g, 0, "roll", step);
    assert(upgradeOpen(g, p));
    p.cash = 0;
    assert(!send(g, 0, "build"));
    assert.equal(t.lv, 0);
    assert.equal(p.cash, 0);
    p.cash = 2100;
    assert(send(g, 0, "build", 0, t.big ? 0 : null));
    assert(!upgradeOpen(g, p));
    p.managed = false;
    t.lv = max;
    assert(!upgradeOpen(g, p));
    assert(!send(g, 0, "build"));
  }
});
test("opening assets and first quiet-round delta", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  const g = realGame(["a", "b", "c"]);
  for (const p of g.players) {
    assert.deepEqual(
      [p.cash, p.bank, p.opening, worth(g, p)],
      [27000, 24000, 51000, 51000],
    );
    send(g, p.id, "roll", 1);
  }
  settle(g);
  assert(g.players.every((p) => p.delta === 0));
});
test("payments are actual transfers, one event per landing after street aggregation and voucher", () => {
  const g = setup(),
    [owner, payer, other] = g.players;
  const [a, b] = roads[0].path.slice(1, 3);
  g.board[a].owner = owner.id;
  send(g, payer.id, "roll", 1);
  const full = fee(g.board[a]);
  assert.equal(g.payments.length, 1);
  assert.equal(g.payments[0].amount, full);
  g.board[b].owner = owner.id;
  g.board[b].lv = 5;
  other.cards[2] = 1;
  send(g, other.id, "roll", 1);
  const reduced = discount(full + Math.round(fee(g.board[b]) / 2));
  assert.deepEqual(
    g.payments.map(({ id, payer, owner, amount }) => [
      id,
      payer,
      owner,
      amount,
    ]),
    [
      [1, 1, 0, full],
      [2, 2, 0, reduced],
    ],
  );
  assert.equal(owner.bank, 12000 + full + reduced);
  assert.equal(other.cash, 15000 - reduced);
  assert.deepEqual(view(g, 0).payments, view(g, 2).payments);
  send(g, 0, "roll", 1);
  settle(g);
  assert.equal(g.payments.length, 2);
});
test("no event before opening or on personal research, both stops log actual business income", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const g = setup(),
    [owner, payer] = g.players,
    t = g.board[mall];
  Object.assign(t, { owner: 0, kind: 3, lv: 0 });
  payer.pos = roads[0].path[6];
  land(g, payer);
  t.lv = 1;
  owner.pos = mall;
  land(g, owner);
  assert.equal(g.payments.length, 0);
  for (const pos of [mall, roads[0].path[6]]) {
    payer.pos = pos;
    land(g, payer);
  }
  assert.deepEqual(
    g.payments.map((e) => [e.site, e.amount, e.label]),
    [
      [mall, 550, "研发费"],
      [mall, 550, "研发费"],
    ],
  );
});

test("shore parks separate independent streets and pay only on landing", () => {
  for (const road of [roads[0], roads[2]]) {
    const g = setup(),
      p = g.players[0];
    const [a, park, b] = road.path.slice(12, 15);
    assert.equal(tiles[park].base, "park");
    assert.notEqual(tiles[a].street, tiles[b].street);
    assert.equal(tiles[a].number, 5);
    assert.equal(tiles[b].number, 5);
    p.pos = a;
    p.from = road.path[11];
    p.direction = null;
    assert(send(g, 0, "roll", 1));
    assert.equal(p.cash, 15450);
    const q = g.players[1];
    q.pos = a;
    q.from = road.path[11];
    q.direction = null;
    assert(send(g, 1, "roll", 2));
    assert.equal(q.cash, 15000);
  }
  assert.equal(fee({ price: 1000, lv: 0 }), 180);
  assert.equal(fee({ price: 1000, lv: 5 }), 900);
});

test("both seafronts keep four aligned homes on each side of the central fate stop", () => {
  for (const row of [
    [33, 34, 35, 36, 48, 47, 46, 45, 44],
    [78, 79, 80, 81, 93, 92, 91, 90, 89],
  ]) {
    const direction = Math.sign(14 - tiles[row[0]].y);
    for (const [n, index] of row.entries()) {
      const t = tiles[index];
      assert.equal(t.x, tiles[row[0]].x);
      assert(Math.abs(t.y - (14 + direction * (n - 4) * 1.395)) < 1e-8);
      if (n) assert(neighbors[index].includes(row[n - 1]));
      if (n === 4) {
        assert.equal(t.base, "fate");
        assert(!t.plot);
      } else assert.equal(t.plot.y, t.y);
    }
  }
});
