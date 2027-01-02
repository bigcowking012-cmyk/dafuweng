import test from "node:test";
import assert from "node:assert/strict";
import { setupGame, act, bot, upgradeOpen } from "../public/game.js";
import {
  neighbors,
  tiles,
  setKind,
  land,
  competition,
  cashReserve,
  serviceFee,
} from "../public/city.js";
import { advance, enterOffice, closeDay } from "../public/visits.js";
import {
  earlyPrice,
  bankQuote,
  transferFunds,
  loanLimit,
} from "../public/banking.js";
import { weightedCard, give, cards, shopPrices } from "../public/deck.js";
import { hurt } from "../public/encounters.js";
import { addCoverage } from "../public/insurance.js";
import { compensation } from "../public/auction.js";
import { pack, unpack } from "../public/saves.js";
function scenario(kind = 7, lv = 3) {
  const g = setupGame(["钱多多", "苏小满"], 300, [0, 1]),
    [p, q] = g.players;
  q.auto = true;
  g.boxes = [];
  g.drops = {};
  const t = g.board.find((x) => x.big);
  Object.assign(t, { owner: 1, lv });
  setKind(g, t, kind);
  const before = neighbors[t.parcel].find((i) => tiles[i].parcel !== t.parcel);
  Object.assign(p, { pos: before, direction: t.parcel });
  const send = (op, n, k = p.bankSerial, term = 7) =>
    act(g, p, { op, n, k, round: g.round, term, revision: p.bankRevision });
  return { g, p, q, t, send };
}
test("private bank: two entrances share one visit, borrowing requires the final step", () => {
  for (const n of [1, 2, 3]) {
    const { g, p, q, t, send } = scenario();
    assert(send("roll", n, null));
    assert.equal(p.visit, "bank");
    assert.equal(p.bankSerial, 1);
    assert.equal(p.privateBank.name, t.brand);
    assert.equal(send("loan", 10000, 1, 14), n < 3);
    const before = [p.cash, p.bank, q.bank];
    assert(!send("transfer", 15001));
    assert(!send("transfer", 1000, 0));
    assert(send("transfer", 1000));
    assert.deepEqual(
      [p.cash, p.bank, q.bank],
      [
        before[0] - 1025 + (tiles[p.pos].base === "park" ? 450 : 0),
        before[1] + 1000,
        before[2] + 25,
      ],
    );
    assert(!send("transfer", 1000));
    assert.equal(p.bankSerial, 1);
    assert.equal(p.remaining, 0);
  }
});
test("5 private limits, locked cash, self exemption and exact fee rounding", () => {
  for (let lv = 1; lv <= 5; lv++) {
    const { g, p, q, send } = scenario(7, lv);
    assert(send("roll", 1, null));
    assert.equal(loanLimit(p), 5000 * (1 + lv));
    assert.equal(bankQuote(p).withdrawMax, 5000 * lv);
    p.cash = 1100;
    p.bank = 1025;
    assert.equal(bankQuote(p, 75).depositMax, 1000);
    assert(!transferFunds(g, p, 1001, 75));
    const b = q.bank;
    assert(send("transfer", -1000));
    assert.equal(q.bank, b + 25);
    assert.equal(p.bank, 0);
  }
  const { g, p, t, send } = scenario();
  t.owner = 0;
  assert(send("roll", 1, null));
  assert(!upgradeOpen(g, p));
  assert.equal(bankQuote(p, 0, 1001).fee, 0);
  assert(send("transfer", 1000));
  assert(upgradeOpen(g, p));
});
test("one fixed loan, early settlement, expiration and issuer survive saves", () => {
  for (const early of [true, false]) {
    const { g, p, t, send } = scenario();
    assert(send("roll", 1, null));
    for (const n of [0, 1, 3333, 21000]) assert(!send("loan", n));
    assert(!send("loan", 3000, 1, 8));
    assert(send("loan", 10000, 1, 14));
    assert(!send("loan", 1000));
    assert.equal(p.loan.amount, 10400);
    assert.equal(earlyPrice(g, p.loan), 10029);
    setKind(g, t, 8);
    t.owner = 0;
    const h = unpack(pack(g, {})).g,
      [a, b] = h.players,
      prev = b.bank;
    enterOffice(a, "bank");
    if (early) {
      a.remaining = 1;
      a.cash = 1;
      const repay = () =>
        act(h, a, {
          op: "repay",
          round: h.round,
          k: a.bankSerial,
          revision: a.bankRevision,
        });
      assert(!repay());
      a.cash = 10029;
      assert(repay());
      assert(!repay());
      assert.equal(a.cash, 0);
      assert.equal(b.bank, prev + 14);
    } else {
      h.round = a.loan.due;
      a.cash = 0;
      closeDay(h);
      closeDay(h);
      assert.equal(a.cash, -10400);
      assert.equal(b.bank, prev + 200);
    }
    assert(!a.loan);
  }
});
test("bath uses an actual story receipt and one fee per day, no second visit draw", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  for (let lv = 1; lv <= 5; lv++) {
    const { g, p, q, t, send } = scenario(8, lv);
    const old = q.bank;
    give(p, cards.consumption_coupon);
    assert(send("roll", 1, null));
    assert.equal(p.serviceNotice.paid, serviceFee(t, 0, true));
    assert.equal(p.journal[0].key, p.landingReceipt);
    assert(p.journal[0].bath);
    assert(send("readLanding", p.landingReceipt));
    const key = p.serviceNotice.key;
    assert(q.bank > old);
    p.pos = t.parcel;
    land(g, p);
    assert.equal(p.serviceNotice.key, key);
  }
});
test("private coverage is consecutive, follows original insurer and pays both accident and vehicle once", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  for (let lv = 1; lv <= 5; lv++) {
    const { g, p, q, t, send } = scenario(9, lv);
    addCoverage(g, p, 2);
    assert(send("roll", 1, null));
    assert.equal(p.serviceNotice.die, 4);
    assert.equal(p.serviceNotice.paid, 20 * (25 + 5 * lv));
    addCoverage(g, p, 1);
    assert.deepEqual(
      p.policies.map((x) => [x.start, x.end]),
      [
        [1, 2],
        [3, 22],
        [23, 23],
      ],
    );
    t.owner = 0;
    q.bank = 0;
    g.round = 2;
    hurt(g, p, "mine", "a");
    assert.equal(g.insurance.claims, 800);
    g.round = 22;
    p.vehicle = { id: "car" };
    give(p, cards.shield);
    hurt(g, p, "mine", "b");
    assert(p.vehicle);
    assert.equal(q.bank, 0);
    hurt(g, p, "mine", "c");
    hurt(g, p, "mine", "c");
    assert.equal(q.bank, -800 - shopPrices.car);
    g.round = 23;
    hurt(g, p, "mine", "d");
    assert.equal(g.insurance.claims, 1600);
  }
});
test("competition includes an owner's other operating branches, never a bank", () => {
  const { g, p, t, q } = scenario(8);
  const other = g.board.filter((x) => x.big && x !== t).slice(0, 3);
  other.forEach((x, i) =>
    Object.assign(x, { kind: 8, owner: i % 2, lv: [2, 3, 5][i] }),
  );
  assert.equal(competition(g, t, 4), 120);
  assert.equal(competition(g, t), 105);
  p.pos = t.parcel;
  const b = q.bank;
  land(g, p);
  assert.equal(q.bank, b + 500 - 105);
  setKind(g, t, 7);
  assert.equal(competition(g, t, 6), 0);
});
test("quotes and supply weights include both boundaries and exclude zeros", (ctx) => {
  const values = [0, 0.99999];
  ctx.mock.method(Math, "random", () => values.shift());
  assert.deepEqual(compensation(1249), { pct: 90, base: 1124 });
  assert.deepEqual(compensation(1249), { pct: 110, base: 1373 });
  const rows = [0, 0.5, 1].map((drawWeight) => ({ drawWeight }));
  assert.equal(
    weightedCard(rows, () => 0),
    rows[1],
  );
  assert.equal(
    weightedCard(rows, () => 1 / 3),
    rows[2],
  );
  assert(!weightedCard([rows[0]]));
  for (const drawWeight of [-1, NaN, Infinity])
    assert.throws(() => weightedCard([{ drawWeight }]));
});
test("a standing turn reverses twice, a net survives a stop, an empty turn and a save", () => {
  const { g, p, t, send } = scenario();
  t.owner = -1;
  p.from = neighbors[p.pos].find((i) => i !== p.direction);
  const dir = p.direction;
  give(p, cards.turn, 2);
  give(p, cards.net);
  assert(send("card", cards.net, null));
  assert(send("card", cards.turn, null));
  assert.equal(p.direction, p.from);
  assert(send("card", cards.turn, null));
  assert.equal(p.direction, dir);
  assert.equal(p.roll, 0);
  give(p, cards.stay);
  assert(send("roll", 0, "stay"));
  assert(p.net);
  const h = unpack(pack(g, {})).g,
    a = h.players[0];
  h.round++;
  a.moveId = "";
  a.remaining = 1;
  advance(h, a, 100);
  assert(a.net);
  h.round++;
  a.remaining = 1;
  h.boxes = [neighbors[a.pos].find((i) => i !== a.from)];
  h.drops[h.boxes[0]] = { card: "mine" };
  advance(h, a, 200);
  assert(!a.net);
  assert(!a.cards[cards.net]);
});
test("bots refill a negative wallet on a legal visit, reserve increases on a developed board", (ctx) => {
  ctx.mock.method(Math, "random", () => 0);
  const { g, p } = scenario();
  const site = tiles.findIndex((x) => x.office === "bank");
  Object.assign(p, {
    pos: neighbors[site][0],
    direction: site,
    cash: -1000,
    bank: 15000,
  });
  assert.equal(cashReserve(g, p), 5000);
  bot(g, p);
  assert.equal(p.cash, 12000);
  assert.equal(p.bank, 2000);
  for (const x of g.board.filter((x) => x.price && !x.big))
    Object.assign(x, { owner: 1, lv: 5, price: 9000 });
  assert(cashReserve(g, p) > 5000);
});
