import test from "node:test";
import assert from "node:assert/strict";
import { game, market, settle, extend, worth } from "../public/game.js";
import { economy, order } from "../public/economy.js";
import {
  quote,
  interest,
  growth,
  inputs,
  weekEnd,
  assess,
  commerce,
} from "../public/industry.js";
const make = () => game(["甲", "乙"]);
const close = (g) =>
  economy(
    g,
    [],
    g.players.map((p) => p.notes),
  );

test("interest uses end balances, carries fractions and compounds only after posting", () => {
  const g = make(),
    p = g.players[0];
  g.round = 7;
  p.bank = 14000;
  interest(g, p);
  assert.equal(p.bank, 14006);
  p.daysBalance = 14006 * 6;
  g.round = 14;
  interest(g, p);
  assert.equal(p.bank, 14048);
  assert(Math.abs(p.fraction - 0.018) < 1e-7);
  g.limit = g.round = 20;
  for (const q of g.players) q.roll = 1;
  settle(g);
  const balance = p.daysBalance;
  assert(extend(g, 20));
  assert.equal(p.daysBalance, balance);
  assert(!extend(g, 20));
});

test("price anchor is distinct from operating unit, weekly dividend precedes trading", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  const g = make(),
    [a, b] = g.players,
    f = g.firms[0];
  assert.deepEqual(
    g.firms.map((x) => x.base),
    [1920, 2320, 2080, 1560, 1640],
  );
  assert.equal(f.unit, 480);
  a.hold[0] = 3;
  close(g);
  assert.equal(a.bank, 12000);
  assert.equal(f.price, 1920);
  g.round = 7;
  f.week = Array(6).fill(400);
  a.orders[0] = -1;
  b.orders[0] = 1;
  close(g);
  assert.equal(f.dividend, Math.floor((2400 + f.profit) / 200));
  assert.equal(a.bank, 12000 + 3 * f.dividend + 1824);
  assert.equal(b.bank, 12000 - 1920);
  assert.equal(f.week.length, 0);
  assert.equal(f.weekly.day, 7);
});
test("28-day pressure adjusts baseline without compounding quotes or increasing issued lots", () => {
  const f = make().firms[1];
  f.pressure = Array(27).fill(1.6);
  growth(f, 1.6, 0.05);
  assert.equal(f.baseline, f.initial * 1.02);
  f.returns = [0.034];
  f.scale = f.initial * 1.5;
  assert(Math.abs(quote(f) - f.base * 1.1) < 2);
  f.price = 9999;
  assert(Math.abs(quote(f) - f.base * 1.1) < 2);
  assert.equal(f.issued, 0);
});
test("daily procurement expires, input scarcity hurts margins and trade is temporary", () => {
  const g = make(),
    t = g.board.find((t) => t.big);
  t.lv = 1;
  t.kind = 0;
  t.built = 1;
  const early = market(g);
  g.round = 8;
  const later = market(g);
  assert.equal(early[1].d - later[1].d, 16);
  assert.equal(later[0].d, early[0].d);
  later[4] = { s: 1, d: 1000 };
  assert(inputs(g.firms[1], later) > 0);
  later[1] = { s: 1, d: 99 };
  g.imports[1] = { short: 13, until: 0 };
  commerce(g, later, [], []);
  const before = market(g)[1].s;
  g.round = 9;
  assert(market(g)[1].s > before);
  g.round = 23;
  assert.equal(market(g)[1].s, before);
});
test("warning, stepwise recovery and final closure cancel pending trades, preserve other IDs", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  const g = make(),
    [p, q] = g.players,
    [f, other] = g.firms;
  Object.assign(f, { losses: 1, week: [-5], returns: [-0.01] });
  weekEnd(f, 14, []);
  assert.equal(f.stage, 1);
  assert.equal(f.warned, 14);
  f.losses = 3;
  assess(f, 28, -1);
  assert.equal(f.stage, 2);
  assess(f, 35, 1);
  assert.equal(f.stage, 1);
  assert.equal(f.losses, 0);
  Object.assign(f, { stage: 3, losses: 7, week: Array(6).fill(-5000) });
  assess(f, 55, -1);
  assert.equal(f.stage, 3);
  p.hold[f.id] = 4;
  p.hold[other.id] = 1;
  p.orders[f.id] = -2;
  q.orders[f.id] = 1;
  g.round = 56;
  close(g);
  assert(!g.firms.includes(f));
  assert.equal(g.vacant[0], 56);
  assert.equal(p.hold[0], undefined);
  assert.equal(p.hold[1], 1);
  assert.equal(q.bank, 12000);
  assert.equal(p.bank, 12000 + other.dividend + 4 * quote(f));
  assert.equal(worth(g, p), 15000 + p.bank + other.price);
  p.visit = "market";
  assert(!order(g, p, 0, 1));
  assert(order(g, p, 1, 1));
  g.round = 84;
  close(g);
  const replacement = g.firms.find((x) => x.type === 0);
  assert(replacement.id >= 5);
  assert.equal(p.hold[replacement.id], undefined);
  assert.equal(p.hold[1], 2);
});

test("one shared visit budget, reductions free capacity and stock orders are independent", () => {
  const g = make(),
    [p, q] = g.players;
  for (const player of [p, q]) {
    player.visit = "market";
    player.hold[1] = 4;
  }
  p.remaining = 2;
  q.remaining = 0;
  assert(order(g, p, 0, 1));
  assert(order(g, p, 1, -1));
  assert(!order(g, p, 2, 1));
  assert(!order(g, p, 1, -2));
  assert(order(g, p, 1, 0));
  assert(order(g, p, 0, 2));
  assert(order(g, q, 1, -3));
  assert(order(g, q, 0, 1));
  assert(!order(g, q, 0, 2));
  assert(order(g, q, 0, 0));
  assert(order(g, q, 1, -4));
  p.visit = "stock";
  p.bank = 100000;
  assert(order(g, p, "s0", 5));
});
test("one payout draw per profitable factory, unchanged quote and no draw during losses", (t) => {
  let draw = 0,
    count = 0,
    price;
  const g = make();
  t.mock.method(Math, "random", () => {
    count++;
    return draw;
  });
  for (const [r, amount] of [
    [0, 8],
    [0.2, 14],
    [0.799, 14],
    [0.8, 20],
  ]) {
    draw = r;
    const f = structuredClone(g.firms[0]);
    f.week = Array(7).fill(400);
    const next = weekEnd(f, 7, []);
    price ??= next;
    assert.equal(next, price);
    assert.equal(f.dividend, amount);
    assert.equal(f.weekly.percent, amount * 5);
  }
  const f = g.firms[0];
  f.week = [-100];
  weekEnd(f, 7, []);
  assert.equal(f.dividend, 0);
  assert.equal(count, 4);
});
