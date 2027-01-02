import { post } from "../public/ledger.js";
import { fixedFunds as game } from "../fixtures/funds.js";
import { give, cards } from "../public/deck.js";
import test from "node:test";
import assert from "node:assert/strict";
import { act, expire, settle, autoFinish, view } from "../public/game.js";
import { tiles, neighbors } from "../public/city.js";
import { eligible, valueOfLot } from "../public/auction.js";
import { bankNeed, stockTrade, stockQuote } from "../public/economy.js";

function arrive(bank, steps = 1) {
  const g = game(["甲", "乙"]);
  g.boxes = [];
  const p = g.players[0],
    pos = tiles.findIndex((t) => t.office === "bank");
  Object.assign(p, {
    bank,
    cash: -2000,
    pos: neighbors[pos][0],
    from: null,
    direction: pos,
    cards: [1, 0, 0],
  });
  const send = (op, n) =>
    act(
      g,
      p,
      { op, n, k: op === "transfer" ? p.bankSerial : p.pos, round: g.round },
      100,
    );
  assert(send("roll", steps));
  assert.equal(p.visit, "bank");
  if (!p.remaining) assert(send("decline"));
  return { g, p, send, pos };
}
test("bank stop cannot close or borrow until cash is covered, or deposit is exhausted", () => {
  const { p, send } = arrive(5000);
  assert(!send("ready"));
  assert(!send("loan"));
  assert(!send("transfer", 1));
  assert(send("transfer", -500));
  assert(!send("ready"));
  assert(send("transfer", -1500));
  assert.equal(p.cash, 0);
  assert.equal(p.visit, null);
  assert(!send("loan"));
  for (const bank of [0, 800]) {
    const { p, send } = arrive(bank);
    if (bank) {
      assert(!send("ready"));
      assert(send("transfer", -bank));
    }
    assert.equal(p.cash, bank - 2000);
    assert(p.declined);
    if (p.visit) assert(send("leaveBank", p.bankSerial));
    assert(send("ready"));
  }
});
test("bank transit without stock reservations and timeout takes the minimum exactly once", () => {
  for (const manual of [true, false]) {
    const { g, p, send, pos } = arrive(5000, 2);
    assert(!send("resume", pos));
    assert(!send("transfer", 500));
    if (manual) {
      assert(!send("releaseBuys"));
      assert(send("transfer", -2000));
      assert(!send("resume", pos));
    } else autoFinish(g, p, 110);

    assert.equal(p.bank, 3000);
    assert.equal(p.ledger.filter((e) => e.bank === -2000).length, 1);
    assert(!send("resume", pos));
  }
});
function weekend(round = 7) {
  const g = game(["甲", "乙", "丙"]);
  g.boxes = [];
  g.round = round;
  // This fixture asserts exact auction balances. Random city news is tested in stories.test.js.
  g.checked = round;
  for (const p of g.players)
    Object.assign(p, { cash: -10000, bank: 0, ready: true, roll: 2 });
  return g;
}
test("distress depends only on liquid funds after subsidy, on completed weeks with property", () => {
  for (const day of [6, 7]) {
    const g = weekend(day);
    const a = g.board.find((t) => t.price && !t.big);
    a.owner = 0;
    if (day === 7) g.players[0].cash = -1000;
    settle(g, 0);
    assert.equal(a.owner, 0);
    assert(!g.sale);
    assert.equal(g.round, day + 1);
    if (day === 7) assert.equal(g.players[0].cash, 0);
  }
});
test("weekly batch pays every seller before the first bid, retains levels and publishes once", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const g = weekend();
  const [p, q, buyer] = g.players;
  Object.assign(buyer, { cash: 25000, bank: 10000, daysBalance: 60000 });
  const a = g.board.find((t) => t.price && !t.big),
    b = g.board.find((t) => t.price && t.big);
  a.owner = 0;
  Object.assign(b, { owner: 1, lv: 2, kind: 0 });
  settle(g, 0);
  assert.equal(g.sale.source, "debt_purchase");
  assert(g.sale.preparing);
  assert.equal(a.owner, -1);
  assert.equal(b.owner, -1);
  for (const [player, lot] of [
    [p, a],
    [q, b],
  ]) {
    assert.equal(player.cash, -9000);
    assert.equal(player.bank, valueOfLot(lot));
  }
  assert(!eligible(g.sale, 0));
  assert(eligible(g.sale, 1));
  assert(!view(g, 0).closing);
  assert(!g.paper);
  const cash = p.cash,
    price = g.sale.base + 100,
    deposit = buyer.bank;
  settle(g, 50);
  expire(g, 5000);
  assert(
    act(
      g,
      buyer,
      { op: "raisePublic", k: g.sale.id, n: price, round: g.round },
      5001,
    ),
  );
  expire(g, 20001);
  assert.equal(a.owner, 2);
  assert.equal(g.sale.owner, 1);
  assert.equal(p.cash, cash);
  expire(g, 40001);
  assert(!g.sale);
  settle(g, 40002);
  assert.equal(g.round, 8);
  assert.equal(b.owner, -1);
  assert.equal(b.lv, 2);
  assert.equal(b.ask, valueOfLot(b));
  assert.equal(g.paper.stories.filter((x) => x.includes("100%")).length, 2);
  assert.equal(buyer.cash, 26000 - price);
  assert.equal(buyer.bank, deposit);
  assert.equal(g.firms[0].reports.length, 1);
});
test("a deficit can cost only one property per week", () => {
  const g = weekend(),
    lots = g.board.filter((t) => t.price && !t.big).slice(0, 2);
  for (const t of lots) t.owner = 0;
  for (const day of [7, 14]) {
    g.round = day;
    for (const p of g.players) p.roll = 2;
    settle(g, 0);
    assert.equal(g.sale.total, 1);
    expire(g, 20000);
    assert(!g.sale);
    settle(g, 20001);
    assert.equal(lots.filter((t) => t.owner === 0).length, 2 - day / 7);
  }
});
test("immediate trades book actual cost, net sale receipts and private bounded ledger", () => {
  const { g, p, send } = arrive(5000);
  assert(send("transfer", -2500));
  for (let i = 0; i < 101; i++)
    post(g, p, i % 2 ? 1 : -1, i % 2 ? -1 : 1, "流水测试", "转账");
  assert.equal(p.ledger.length, 100);
  const price = g.stocks[0].price;
  const trade = (n) =>
    stockTrade(g, p, {
      n,
      k: "s0",
      round: g.round,
      ...stockQuote(g, p, g.stocks[0]),
    });
  g.players[1].hold.s0 = 19;
  assert(!trade(2));
  assert(trade(1));
  assert.equal(p.fills[0].filled, 1);
  assert.equal(p.basis.s0, price + 30);
  assert.equal(p.ledger[0].bank, -price - 30);
  assert(trade(-1));
  assert.equal(p.basis.s0, 0);
  assert.equal(p.investments.s0.returned, price - 30);
  for (const k of ["stockSerial", "ledger", "fills", "basis", "investments"])
    assert(!(k in view(g, 1).players[0]));
});

import { operatingDebit, spendable } from "../public/ledger.js";

import { interest } from "../public/industry.js";
test("a bank visit covers overdrawn deposits only to the extent positive cash permits", () => {
  for (const [cash, n] of [
    [3000, 800],
    [800, 800],
    [500, 500],
    [0, 0],
    [-100, 0],
  ]) {
    const { g, p, send } = arrive(-800);
    p.cash = cash;
    assert.equal(bankNeed(g, p).need, n);
    if (n) {
      assert(!send("ready"));
      assert(!send("loan"));
      assert(!send("transfer", -1));
      assert(!send("transfer", cash + 1));
      assert(send("transfer", n - 1));
      assert(!send("ready"));
      assert(send("transfer", 1));
    }
    assert.deepEqual([p.cash, p.bank], [cash - n, n - 800]);
    assert(!send("transfer", -1));
    assert(p.declined);
    if (p.visit) assert(send("leaveBank", p.bankSerial));
    assert(send("ready"));
  }
});
test("bank pass, timeout and restored snapshot settle negative deposits once", () => {
  for (const manual of [true, false]) {
    const { g, p, pos, send } = arrive(-800, 2);
    p.cash = 3000;
    assert(!send("resume", pos));
    assert.equal(bankNeed(g, p, 2600).need, 400);
    if (manual) {
      assert(send("transfer", 1000));
      assert(!send("resume", pos));
    } else autoFinish(g, p, 125);
    const restored = view(g, 0).players[0];
    assert.equal(restored.bank, manual ? 200 : 0);
    assert.equal(restored.ledger.filter((x) => x.group === "转账").length, 1);
    assert(!send("resume", pos));
  }
});
test("required charges reduce spendable deposits and negative days earn nothing", () => {
  const g = game(["甲", "乙"]),
    p = g.players[0];
  p.bank = 5000;
  p.hold.s0 = 1;
  operatingDebit(g, p, 2000, "经营");
  assert.equal(spendable(g, p), 3000);
  operatingDebit(g, p, 3200, "奖金");
  assert.deepEqual([p.cash, p.bank, spendable(g, p)], [15000, -200, 0]);
  const trade = (n) =>
    stockTrade(g, p, {
      n,
      k: "s0",
      round: g.round,
      ...stockQuote(g, p, g.stocks[0]),
    });
  assert(!trade(1));
  interest(g, p);
  assert.equal(p.daysBalance, 0);
  assert(trade(-1));
  assert.equal(p.bank, -200 + 970);
});

test("a bank home with a free pass resolves rent before correcting a negative account", () => {
  const g = game(["A", "B"]),
    p = g.players[0];
  const pos = tiles.findIndex((t) => t.office === "bank");
  const { price } = g.board[pos];
  Object.assign(g.board[pos], { owner: 1 });
  Object.assign(p, { cash: -1, pos: neighbors[pos][0], direction: pos });
  g.boxes = [];
  give(p, cards.free_pass);
  const send = (op, n) => act(g, p, { op, n, round: 1 }, 100);
  assert(send("roll", 1));
  assert(p.rentDue);
  assert.equal(p.rentDue.amount, Math.round(price * 0.18));
  assert(send("rent", 1));
  assert(!send("ready"));
  assert(send("transfer", -1));
  assert(send("ready"));
});
