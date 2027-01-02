import { fixedFunds as game } from "../fixtures/funds.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  act,
  expire,
  view,
  settle,
  locked,
  autoFinish,
  nextDay,
  bot,
  upgradeOpen,
} from "../public/game.js";
import {
  roads,
  land,
  fee,
  cost,
  service,
  canImprove,
  deliver,
  parcel,
} from "../public/city.js";
import { cards, give } from "../public/deck.js";
import {
  beginSale,
  enqueue,
  tickSale,
  valueOfLot,
  candidates,
} from "../public/auction.js";
const road = roads[0].path;
const setup = (kind = 0, lv = 1) => {
  const g = game(["甲", "乙", "丙"]);
  g.boxes = [];
  const [a, b, c] = g.players,
    t = g.board[road[5]];
  Object.assign(t, { kind, lv, owner: 0 });
  for (const p of g.players) p.pos = t.parcel;
  const send = (p, op, n, k = g.sale?.id, time = g.sale ? 5000 : 0) =>
    act(g, p, { op, n, k, round: g.round }, time);
  return { g, a, b, c, t, send };
};
test("tier 1 through 5 prices, upgrade costs, income, and operating costs", () => {
  const tables = [
    [275, 450, 625, 800, 975],
    [420, 650, 950, 1300, 1750],
    [550, 900, 1250, 1600, 1950],
    [500, 750, 1050, 1450, 1950],
    [650, 900, 1200, 1550, 1950],
    [500, 750, 1000, 1300, 1600],
  ];
  for (const [kind, fees] of tables.entries())
    for (let lv = 1; lv <= 5; lv++) {
      const { g, t } = setup(kind, lv);
      assert.equal(fee(t), fees[lv - 1]);
      assert.equal(canImprove(g, t), lv < 5);
      assert.equal(
        cost({ ...t, lv: lv - 1 }),
        [2100, 2100, 4200, 6300, 8400][lv - 1],
      );
      assert.equal(service(kind, lv).cost, [0, 140, 105, 140, 0, 0][kind] * lv);
    }
});
test("shop and lab: one reward, exact tier boundaries, owner pays even on failure", (ctx) => {
  let r = 0,
    dice = false;
  ctx.mock.method(Math, "random", () => {
    if (dice) {
      dice = false;
      return 0.5;
    }
    return r;
  });
  for (let lv = 1; lv <= 5; lv++)
    for (const kind of [1, 3]) {
      for (const [roll, expected] of kind === 1
        ? [
            [0, 0],
            [79 - lv * 2, 1],
            [98 - lv, 2],
          ]
        : [
            [36, -1],
            [37, 1],
            [95 - lv, 2],
          ]) {
        r = (roll + 0.01) / 100;
        const { g, a, b, t } = setup(kind, lv);
        for (const p of [a, b]) {
          p.cards = [];
          give(p, cards.consumption_coupon);
          const before = a.bank;
          dice = true;
          t.changed = g.round;
          land(g, p);
          assert.equal(p.cards[cards.consumption_coupon], p === a ? 1 : 0);
          assert.equal(
            a.bank,
            before +
              (p === a ? 0 : Math.floor(Math.round((fee(t) * 110) / 100) / 2)) -
              lv * 160,
          );
          assert.equal(
            p.cards.reduce((v, n) => v + n, 0),
            (p === a ? 1 : 0) + (expected >= 0 ? 1 : 0),
          );
          assert.match(
            p.effect,
            new RegExp(
              expected === -1 ? "研发失败" : ["普通", "稀有", "珍贵"][expected],
            ),
          );
        }
      }
    }
});
test("hotel blocks exactly next day, permits nonmovement cards, timeout does not charge twice", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, a, b, send } = setup(0, 5);
  land(g, a);
  assert(!a.hotelDay);
  give(b, cards.consumption_coupon);
  land(g, b);
  assert.equal(b.cash, 14450);
  assert.equal(b.hotelDay, 2);
  nextDay(g);
  assert(!send(b, "roll", 1));
  assert(!send(b, "roll"));
  give(b, cards.insurance);
  assert(send(b, "card", cards.insurance));
  assert(send(b, "ready"));
  autoFinish(g, b);
  assert.equal(b.cash, 14450);
  assert.equal(g.payments.length, 1);
  nextDay(g);
  b.ready = false;
  assert(send(b, "roll", 1));
});
test("amusement payout comes from owner, coupon does not discount prize, food caps at four", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.99);
  for (let lv = 1; lv <= 5; lv++) {
    const { g, a, b, t } = setup(4, lv);
    give(b, cards.consumption_coupon);
    give(a, cards.consumption_coupon);
    a.bank = -100;
    land(g, a);
    assert.equal(a.bank, -100);
    assert.equal(a.cards[cards.consumption_coupon], 1);
    land(g, b);
    assert.equal(a.bank, -100 + fee(t) / 2 - 6 * (100 + lv * 20));
    assert.equal(a.bank + b.cash, 14900);
    assert.equal(a.cash, 15000);
    t.kind = 5;
    t.changed = g.round;
    land(g, a);
    assert.equal(a.bonus, [2, 2, 3, 3, 4][lv - 1]);
  }
});
test("delayed upgrades wait for eligible ordinary land and never open a large lot", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.9);
  for (let lv = 1; lv <= 5; lv++) {
    const { g, b, t, send } = setup(2, lv);
    const lot = g.board.find((x) => x.big && x !== t),
      home = g.board.find((x) => x.price && !x.big);
    lot.owner = home.owner = b.id;
    land(g, b);
    const cash = b.cash;
    assert.deepEqual(b.jobs, [7 - lv]);
    home.owner = -1;
    g.round = 7 - lv;
    deliver(g, b);
    assert.equal(b.jobs.length, 1);
    assert(!send(b, "complete", 3, lot.parcel));
    home.owner = b.id;
    nextDay(g);
    assert.equal(home.lv, 1);
    assert.equal(lot.lv, 0);
    assert.equal(b.cash, cash);
  }
});
test("hotel robot and free construction survive day transitions", () => {
  const { g, a, t } = setup(-1, 0);
  const home = g.board.find((x) => x.price && !x.big);
  home.owner = a.id;
  a.jobs = [2];
  a.auto = true;
  a.hotelDay = 2;
  nextDay(g);
  assert.equal(t.lv, 0);
  assert.equal(home.lv, 1);
  bot(g, a);
  assert(a.ready);
  assert.equal(a.roll, 0);
});
test("public transfer: ascending price, reservations, refusal, 3 calls, reconnect and settlement", () => {
  const { g, a, b, c, t, send } = setup(1, 4);
  const base = valueOfLot(t);
  assert(enqueue(g, "forced_auction", a));
  assert(!canImprove(g, t));
  assert(!candidates(g).length);
  for (const q of g.players) {
    q.ready = true;
    q.roll = 1;
  }
  settle(g, 0);
  const id = g.sale.id;
  assert(!send(b, "raisePublic", base, id, 4999));
  expire(g, 5000);
  assert.equal(g.sale.calls, 0);
  assert.equal(g.sale.next, 10000);
  assert(!send(a, "raisePublic", base));
  assert(!send(b, "raisePublic", base - 1));
  assert(!send(b, "raisePublic", 20001));
  assert(send(b, "raisePublic", base));
  assert.equal(locked(g, b), base);
  assert(!send(b, "drop"));
  assert(!send(b, "raisePublic", base + 100));
  expire(g, 10000);
  assert.equal(g.sale.calls, 1);
  expire(g, 15000);
  assert.equal(g.sale.calls, 2);
  assert(!send(c, "raisePublic", base + 99, id, 15900));
  assert.equal(g.sale.calls, 2);
  assert(send(c, "raisePublic", base + 500, id, 19999));
  assert.equal(g.sale.calls, 0);
  assert.equal(locked(g, b), 0);
  assert(send(b, "drop", 0, id, 20000));
  assert(!send(b, "raisePublic", base + 1000, id, 20001));
  assert.equal(view(g, 1).sale.high, base + 500);
  expire(g, 34998);
  assert.equal(g.sale.calls, 2);
  expire(g, 34999);
  expire(g, 35000);
  assert.equal(t.owner, 2);
  assert.equal(t.lv, 4);
  assert.equal(t.kind, 1);
  assert.equal(a.bank, 12500 + base);
  assert.equal(c.cash, 14500 - base);
  assert(!g.sale);
  settle(g, 30001);
  assert.equal(g.round, 2);
});
test("whole-city batch pays all first, keeps unsold levels and resells system property at the frozen price", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, a, b, t, send } = setup(3, 5);
  const house = g.board[road[1]];
  house.owner = 1;
  house.lv = 3;
  const price = valueOfLot(t),
    refund = valueOfLot(house);
  enqueue(g, "citywide_expropriation", a);
  beginSale(g, 0);
  assert.equal(t.owner, -1);
  assert.equal(house.owner, -1);
  assert.equal(a.bank, 12000 + price);
  assert.equal(b.bank, 12000 + refund);
  assert.equal(g.sale.owner, 0);
  land(g, b);
  assert(!g.payments.length);
  tickSale(g, 20000);
  assert.equal(g.sale.owner, 1);
  assert.equal(a.bank, 12000 + price);
  assert(g.sale.preparing);
  tickSale(g, 25000);
  assert(send(b, "raisePublic", refund, g.sale.id, 25010));
  tickSale(g, 40010);
  assert.equal(b.cash, 15000 - refund);
  assert.equal(house.owner, 1);
  b.pos = road[6];
  b.roll = 1;
  assert.equal(parcel(b.pos), t.parcel);
  assert(send(b, "buy"));
  expire(g, 40011);
  assert.equal(t.owner, 1);
  assert(!t.ask);
  assert.equal(t.lv, 5);
  assert.equal(t.kind, 3);
  assert.equal(b.cash, 15000 - refund - price);
  assert(!upgradeOpen(g, b));
});
test("auction card excludes self, refuses invalid target, bot bids, forced sale can fail", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, a, b, c, t, send } = setup();
  give(a, cards.auction_card);
  assert(!send(a, "card", cards.auction_card));
  assert.equal(a.cards[cards.auction_card], 1);
  give(b, cards.auction_card);
  assert(send(b, "card", cards.auction_card));
  assert(!b.active);
  assert.equal(b.cards[cards.auction_card], 0);
  beginSale(g, 0);
  tickSale(g, 20000);
  assert.equal(t.owner, a.id);
  assert.equal(a.cash, 15000);
  enqueue(g, "city_expropriation", a);
  beginSale(g, 20000);
  c.auto = true;
  tickSale(g, 25000);
  assert.equal(g.sale.leader, null);
  tickSale(g, 30000);
  assert.equal(g.sale.leader, c.id);
});
test("crossing former travel threshold does not pay a bonus", () => {
  const { g, b, send } = setup();
  b.travel = 17;
  b.pos = 0;
  b.direction = road[1];
  assert(send(b, "roll", 1));
  assert.equal(b.cash, 15000);
  assert(!g.live.join("").includes("环游"));
});

test("public participants track actual bids until withdrawal, and sale proceeds use deposits", () => {
  const { g, a, b, c, t, send } = setup();
  const amount = valueOfLot(t);
  enqueue(g, "auction_card", b);
  beginSale(g, 0);
  tickSale(g, 5000);
  assert(!send(b, "raisePublic", amount - 1));
  assert.deepEqual(g.sale.bidders, []);
  assert(send(b, "raisePublic", amount));
  assert(send(c, "raisePublic", amount + 100));
  assert.deepEqual(view(g, 0).sale.bidders, [1, 2]);
  assert(send(b, "drop"));
  assert.deepEqual(view(g, 0).sale.passed, [1]);
  tickSale(g, 20000);
  assert(!g.sale);
  assert.deepEqual(
    [a.cash, a.bank, c.cash, c.bank],
    [15000, 12100 + amount, 14900 - amount, 12000],
  );
  assert.equal(a.ledger[0].bank, -c.ledger[0].cash);
  assert.equal(a.ledger[0].cash, 0);
});
test("single expropriation compensates the original owner in deposits once", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, a, t } = setup();
  const amount = valueOfLot(t);
  enqueue(g, "city_expropriation", a);
  beginSale(g, 0);
  tickSale(g, 20000);
  assert.deepEqual([a.cash, a.bank, t.owner], [15000, 12000 + amount, -1]);
  assert.equal(a.ledger.filter((r) => r.bank === amount).length, 1);
});
