import { test } from "node:test";
import assert from "node:assert/strict";
import {
  setupGame as game,
  act,
  settle,
  view,
  expire,
  extend,
} from "../public/game.js";
import { land, resolveRent, fee, rent } from "../public/city.js";
import { give, cards, discount } from "../public/deck.js";
import { enqueue } from "../public/auction.js";

function finishDay(g) {
  for (const p of g.players) {
    p.roll = 1;
    p.ready = true;
  }
  settle(g, 0);
}
test("weekly aid is paid in cash to all seats on days 7 and 84, ends before day 91", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  for (const day of [7, 84, 91]) {
    const g = game(["A", "B", "auto"], day);
    g.round = day - 1;
    g.players[2].auto = true;
    g.players[0].cash = -9000;
    finishDay(g);
    assert.equal(g.round, day);
    assert(!g.paper);
    const cash = g.players.map((p) => p.cash);
    finishDay(g);
    assert.equal(g.paper.day, day);
    assert.equal(g.paper.week, day / 7);
    const delta = day <= 84 ? 1000 : 0;
    const expected = cash.map(
      (v, i) => v + delta + (day === 91 && i === 0 ? 300 : 0),
    );
    for (const p of g.players) {
      const snapshot = view(g, p.id);
      assert.equal(p.cash, expected[p.id]);
      assert.equal(snapshot.players[p.id].weeklyIncome.subsidy, delta);
      assert.equal(p.weeklyIncome.dividend, p.dividendPaid);
      assert.equal(p.weeklyIncome.interest, p.interest);
      assert.equal(
        p.report.some((x) => x.includes("城市扶持补贴")),
        !!delta,
      );
      assert.equal(snapshot.players[(p.id + 1) % 3].weeklyIncome, undefined);
    }
    settle(g);
    assert(extend(g, day));
    assert.equal(g.round, day + 1);
    assert.deepEqual(
      g.players.map((p) => p.cash),
      expected,
    );
    assert.equal(game(["A", "B"]).paper, undefined);
  }
});
test("one public preview per lot, weekly settlement waits for the last call", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const g = game(["A", "B"]);
  g.round = 7;
  const t = g.board.find((t) => t.price && !t.big);
  Object.assign(t, { owner: 1, lv: 2 });
  enqueue(g, "city_expropriation", g.players[0]);
  finishDay(g);
  const cash = g.players[1].cash;
  assert(g.sale.preparing);
  assert(!g.paper);
  expire(g, 4999);
  assert.equal(g.players[1].cash, cash);
  assert(g.sale.preparing);
  expire(g, 5000);
  assert.equal(g.sale.next, 10000);
  assert(!g.sale.preparing);
  expire(g, 19999);
  assert.equal(g.sale.calls, 2);
  assert(!g.paper);
  expire(g, 20000);
  settle(g, 20001);
  assert.equal(g.paper.day, 7);
  assert.equal(g.players[1].cash, cash + 1000);
});
test("same-street earnings sum to money received, including half price and free pass", () => {
  const g = game(["A", "B"]),
    [owner, p] = g.players;
  const t = g.board.find((t) => t.price && !t.big);
  const houses = g.board.filter((a) => a.street === t.street);
  for (const a of houses) Object.assign(a, { owner: 0, lv: 3, price: 1240 });
  p.pos = t.parcel;
  const before = owner.bank,
    total = rent(t, g);
  land(g, p);
  assert.equal(t.history.income, fee(t));
  assert.equal(
    houses.reduce((v, a) => v + a.history.income, 0),
    total,
  );
  give(p, cards.half_rent);
  land(g, p);
  give(p, cards.free_pass);
  land(g, p);
  resolveRent(g, p, true);
  assert.equal(owner.bank - before, total + discount(total));
  assert.equal(
    houses.reduce((v, a) => v + a.history.income, 0),
    owner.bank - before,
  );
  assert(houses.every((a) => a.history.receipts === 2 && a.history.last === 1));
});
test("acquisition ledger uses final price, actual building cost and hotel voucher receipts", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const g = game(["A", "B"]);
  const [a, b] = g.players;
  const t = g.board.find((t) => t.big);
  a.pos = b.pos = t.parcel;
  a.roll = 1;
  const doIt = (op, n, k) => act(g, a, { op, n, k, round: g.round }, 0);
  assert(doIt("buy"));
  expire(g, 10000);
  assert.equal(t.history.price, t.price);
  g.round++;
  a.managed = false;
  give(a, cards.building_coupon);
  assert(doIt("build", 1, 0));
  assert.equal(t.history.spent, discount(2100));
  give(b, cards.consumption_coupon);
  land(g, b);
  assert.equal(t.history.income, 150);
  assert.equal(b.hotelSite, t.parcel);
  assert.equal(b.hotelDay, 3);
  assert.equal(view(g, 1).players[1].hotelDay, 3);
});
