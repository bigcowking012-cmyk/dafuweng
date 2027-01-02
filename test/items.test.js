import { fixedFunds as game } from "../fixtures/funds.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  view,
  expire,
  purchaseOpen,
  upgradeOpen,
} from "../public/game.js";
import {
  cards,
  deck,
  discount,
  fates,
  give,
  rarity,
  drawCard,
} from "../public/deck.js";
import {
  roads,
  tiles,
  neighbors,
  exits,
  land,
  cost,
  fee,
  visibleOwner,
  policyPrices,
  salePrice,
} from "../public/city.js";
import { equalWealth, resolveCards } from "../public/actions.js";
import { fate } from "../public/encounters.js";
import { economy } from "../public/economy.js";
const path = roads[0].path;
function setup() {
  const g = game(["A", "B", "C"]);
  g.boxes = [];
  const [p, q, r] = g.players;
  p.direction = q.direction = r.direction = path[1];
  return { g, p, q, r, t: g.board[path[1]], big: g.board[path[5]] };
}
const send = (g, p, op, n, k, now = 100) =>
  act(g, p, { op, n, k, round: g.round }, now);
const add = (p, id) => give(p, cards[id]);
const use = (g, p, id, k) => send(g, p, "card", cards[id], k);
test("47 cards, 51 fates, six stops and exact rarity boundaries", (t) => {
  assert.deepEqual(
    [0, 1, 2].map((i) => deck.filter((c) => c.tier === i).length),
    [14, 19, 14],
  );
  assert.deepEqual(
    [0, 1, 2].map((i) => fates.filter((c) => c.tier === i).length),
    [22, 17, 12],
  );
  assert.equal(tiles.filter((t) => t.base === "fate").length, 6);
  assert(!deck.some((c) => [22, 31].includes(c.no)));
  let x = 0.7;
  t.mock.method(Math, "random", () => x);
  assert.equal(rarity(70, 25), 1);
  x = 0.95;
  assert.equal(rarity(70, 25), 2);
  const { g, p } = setup();
  assert.equal(drawCard(p, 1).tier, 1);
  assert.equal(drawCard(p).tier, 2);
  assert.equal(view(g, 1).players[0].cards, undefined);
});
test("every fate is reachable in its own tier, resolves just once and records its net effect", (t) => {
  const rng = t.mock.method(Math, "random", () => 0.5);
  for (const event of fates) {
    const { g, p, t: home, big } = setup();
    home.owner = p.id;
    home.lv = 2;
    p.hold[0] = 1;
    p.cover = 1;
    const neighbor = g.board.find(
      (t) => !t.big && t.price && t.street === home.street && t !== home,
    );
    Object.assign(neighbor, { owner: 1, lv: 2 });
    Object.assign(
      g.board.find((t) => t.price && !t.big && t.street !== home.street),
      { owner: 1, lv: 2, price: home.price },
    );
    for (const [i, t] of g.board
      .filter((t) => t.big)
      .slice(0, 2)
      .entries())
      Object.assign(t, { owner: i, kind: 1, lv: 2 });
    p.loan = { amount: 3150, due: 11 };
    g.traps[neighbors[p.pos][0]] = "mine";
    if (event.id === "item_exchange") give(p, 0);
    if (event.id === "pocket_money") p.cash = 100;
    if (event.id === "hardship_aid") {
      p.cash = p.bank = 0;
      p.hold = {};
    }
    const list = fates.filter((x) => x.tier === event.tier);
    const rolls = [
      [0.1, 0.8, 0.99][event.tier],
      (list.indexOf(event) + 0.5) / list.length,
    ];
    rng.mock.mockImplementation(() => rolls.shift() ?? 0.5);
    fate(g, p);
    assert.equal(p.fate.id, event.id);
    assert(p.fate.result);
    const before = structuredClone(p);
    fate(g, p);
    assert.deepEqual(p, before);
    if (["fall", "crash"].includes(event.id)) {
      const n = event.id === "fall" ? 300 : 800;
      assert.equal(p.cash, 15000);
      assert.equal(p.stay.type, "hospital");
      assert.equal(p.bank, 12000 + n);
      assert.deepEqual(
        p.ledger.slice(0, 2).map((r) => [r.cash, r.bank]),
        [[0, n]],
      );
    }
    if (event.id === "investment_subsidy") assert.equal(p.bank, 12057);
    if (event.id === "renovation") assert.equal(home.lv, 3);
    if (event.id === "property_damage") assert.equal(home.lv, 1);
    if (event.id === "lost_card") assert.equal(p.cards[0], 0);
    if (event.id === "cash_tax") assert.equal(p.cash, 14550);
  }
});
test("passing fate, two independent visitors, shared box, eligibility with no assets", (t) => {
  t.mock.method(Math, "random", () => 0);
  const { g, p, q, r } = setup();
  const pos = tiles.findIndex((t) => t.base === "fate");
  g.boxes = [pos];
  for (const a of g.players) {
    a.pos = neighbors[pos][0];
    a.direction = pos;
    a.cash = -10;
    a.bank = 0;
  }
  assert(send(g, r, "roll", 2));
  assert(!r.fate);
  for (const a of [p, q]) {
    assert(send(g, a, "roll", 1));
    assert.equal(a.fate.id, "found_cash");
    assert.equal(a.cash, 490);
  }
  assert(p.reward && !q.reward);
  assert.notEqual(p.fate.key, q.fate.key);
});
test("mine claims go into savings, shield and sweeper continue, roadblocks stop and land", (t) => {
  t.mock.method(Math, "random", () => 0.2);
  for (const mode of ["mine", "shield", "sweeper", "roadblock"]) {
    const { g, p, q } = setup();
    const trap = mode === "roadblock" ? mode : "mine";
    q.pos = path[1];
    add(q, trap);
    assert(use(g, q, trap));
    assert(g.traps[q.pos]);
    p.cover = 1;
    if (mode === "shield") add(p, mode);
    if (mode === "sweeper") {
      add(p, mode);
      assert(use(g, p, mode));
      assert(!g.traps[path[1]]);
    }
    assert(send(g, p, "roll", 2));
    assert(!g.traps[path[1]]);
    assert.equal(p.bank, mode === "mine" ? 12800 : 12000);
    assert.equal(p.cash, mode === "mine" ? 14200 : 15000);
    assert.equal(p.pos === path[1], ["roadblock", "mine"].includes(mode));
    assert(purchaseOpen(g, p) || p.pos !== path[1]);
  }
});
test("rent prompt preempts coupon, times out once, and uses original street charge", () => {
  for (const choice of [0, 1, null]) {
    const { g, p, q, t } = setup();
    t.owner = q.id;
    t.lv = 5;
    add(p, "free_pass");
    add(p, "half_rent");
    assert(send(g, p, "roll", 1));
    assert(!send(g, p, "ready"));
    assert.equal(q.cash, 15000);
    const amount = p.rentDue.amount;
    if (choice === null) expire(g, 10000);
    else assert(send(g, p, "rent", choice));
    assert(!send(g, p, "rent", 1));
    assert.equal(p.cards[2], Number(choice === 1));
    assert.equal(q.bank, 12000 + (choice ? 0 : discount(amount)));
    assert.equal(q.bank + p.cash, 27000);
  }
});
test("double-frontage marker is provisional, bid coupon refunds loser and final price governs subsidy", () => {
  const { g, p, q, big } = setup();
  for (const [a, n] of [
    [p, 5],
    [q, 6],
  ]) {
    add(a, "buy_coupon");
    assert(send(g, a, "roll", n));
    assert.equal(a.visit, "bank");
    assert(send(g, a, "resume", a.pos));
    assert(send(g, a, "buy", 1, 2));
    assert.equal(visibleOwner(g, big), p.id);
    assert.equal(big.owner, -1);
  }
  expire(g, 15101);
  assert(send(g, p, "bid", big.price, null, 15102));
  assert(send(g, q, "bid", big.price + 400, null, 15102));
  expire(g, 15103);
  assert.equal(visibleOwner(g, big), q.id);
  assert.equal(p.cash, 15000);
  assert.equal(p.cards[cards.buy_coupon], 1);
  assert.equal(q.cash, 15000 - (big.price + 400) / 2);
  q.managed = false;
  assert(!upgradeOpen(g, q));
  assert.equal(fee(big), 0);
});
test("price drop expires without compounding or changing an existing auction", () => {
  const { g, p, q, t } = setup();
  const base = t.price;
  send(g, p, "roll", 1);
  assert(send(g, p, "buy"));
  add(q, "price_drop");
  assert(use(g, q, "price_drop", t.street));
  assert.equal(t.price, base / 2);
  assert.equal(salePrice(g, t), base);
  policyPrices(g);
  assert.equal(t.price, base / 2);
  t.normal += 10;
  g.round = 4;
  policyPrices(g);
  assert.equal(t.price, base + 10);
});
test("renovation, building coupon, management limit and conversion", () => {
  const { g, p, q, t, big } = setup();
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((lv) => cost({ lv })),
    [900, 1200, 1500, 1800, 2100],
  );
  assert.deepEqual(
    [0, 1, 2].map((lv) => cost({ lv, big: true })),
    [2100, 2100, 4200],
  );
  t.owner = p.id;
  add(p, "building_coupon");
  send(g, p, "roll", 1);
  assert(send(g, p, "build", 1));
  assert.equal(p.cash, 14600);
  add(p, "worker");
  assert(!use(g, p, "worker", t.parcel));
  big.owner = q.id;
  big.kind = 2;
  add(q, "remodel");
  assert(!use(g, q, "remodel", big.parcel * 10));
  big.lv = 2;
  assert(use(g, q, "remodel", big.parcel * 10));
  assert.equal(big.kind, 0);
  assert.equal(big.lv, 2);
});
test("street policies apply next day, demolition respects property insurance and activity limit", () => {
  const { g, p, q, r, t } = setup();
  t.owner = p.id;
  t.lv = 2;
  add(q, "demolition");
  add(p, "property_insurance");
  assert(use(g, q, "demolition"));
  assert.equal(t.lv, 2);
  add(p, "boom");
  assert(use(g, p, "boom", t.street));
  add(r, "rent_control");
  assert(use(g, r, "rent_control"));
  assert(fee(t) > 0);
  resolveCards(g, []);
  g.round = 2;
  policyPrices(g);
  assert(t.boom && t.sealed);
  assert.equal(fee(t), 0);
  g.round = 9;
  policyPrices(g);
  assert(!t.boom && !t.sealed);
});
test("emergency withdrawal respects balance and equal wealth conserves total money", () => {
  const { g, p, q, r } = setup();

  add(p, "emergency_withdrawal");
  assert(!use(g, p, "emergency_withdrawal", 12001));
  assert(use(g, p, "emergency_withdrawal", 8000));
  assert.equal(p.bank, 4000);

  q.cash = -300;
  q.bank = 100;
  r.cash = 2;
  r.bank = 0;
  const sum = () => g.players.reduce((s, x) => s + x.cash + x.bank, 0);
  const before = sum();
  equalWealth(g.players);
  assert.equal(sum(), before);
  assert.equal(q.cash, 1700);
  for (const x of g.players) {
    x.cash = 0;
    x.bank = 1;
  }
  equalWealth(g.players);
  assert(g.players.every((x) => x.cash === 1 && x.bank === 0));
});
test("stock cards affect tomorrow only, opposite signs cancel and same sign caps at ten points", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  const { g, p, q, r } = setup();
  for (const a of g.players) {
    add(a, "red_stock");
    assert(use(g, a, "red_stock", 0));
  }
  const close = () =>
    economy(
      g,
      [],
      g.players.map((p) => p.notes),
    );
  close();
  assert.equal(g.stocks[0].price, 1000);
  g.round++;
  close();
  assert.equal(g.stocks[0].price, 1100);
  g.round++;
  close();
  assert.equal(g.stocks[0].price, 1100);
});
test("navigation offers a real fork, teleport skips landing, stay reuses the current tile", (t) => {
  t.mock.method(Math, "random", () => 0.4);
  const { g, p, q, r } = setup();
  p.pos = path[1];
  p.direction = 0;
  add(p, "navigation");
  assert(send(g, p, "roll", 0, "navigation"));
  assert.equal(p.visit, "navigate");
  assert(send(g, p, "navigate", exits(p)[0], p.pos));
  assert(!p.remaining);
  add(q, "teleport");
  g.boxes = tiles.map((_, i) => i);
  assert(send(g, q, "roll", 0, "teleport"));
  assert(!q.reward && !q.visit && !purchaseOpen(g, q));
  assert(!q.travel);
  r.pos = tiles.findIndex((t) => t.base === "park");
  add(r, "stay");
  assert(send(g, r, "roll", 0, "stay"));
  assert.equal(r.cash, 15450);
  assert(!r.travel);
});
test("pickup does not move, worker cannot upgrade twice, consumption discount preserves service", () => {
  const { g, p, q, r, big, t } = setup();
  g.boxes = [path[1]];
  add(p, "pickup");
  assert(!use(g, p, "pickup", path[2]));
  assert(use(g, p, "pickup", path[1]));
  assert.equal(p.pos, 0);
  t.owner = q.id;
  add(q, "worker");
  assert(use(g, q, "worker", t.parcel));
  assert.equal(t.lv, 1);
  send(g, q, "roll", 1);
  assert(!upgradeOpen(g, q));
  r.pos = path[5];
  big.owner = p.id;
  big.kind = 5;
  big.lv = 1;
  add(r, "consumption_coupon");
  land(g, r);
  assert.equal(r.cash, 14750);
  assert.equal(p.bank, 12250);
  assert.equal(r.bonus, 2);
});
test("turn follows entry, parity respects slow, acceleration keeps face and turtle overrides", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  const { g, p, q, r } = setup();
  p.pos = path[2];
  p.from = path[1];
  p.direction = path[3];
  add(p, "turn");
  assert(!send(g, p, "roll", 0, "turn"));
  assert(send(g, p, "card", cards.turn));
  assert(!p.roll);
  assert(send(g, p, "roll"));
  assert.equal(p.route[0], path[1]);
  q.slow = 2;
  add(q, "parity_dice");
  assert(send(g, q, "roll", 1, "parity_dice"));
  assert.equal(q.dice[0], 3);
  assert.equal(q.roll, 1);
  add(r, "acceleration");
  assert(send(g, r, "roll", 0, "acceleration"));
  assert.equal(r.dice[0], 4);
  assert.equal(r.roll, 6);
  const table = setup();
  add(table.p, "turtle");
  assert(use(table.g, table.p, "turtle"));
  resolveCards(table.g, []);
  table.g.round++;
  assert(!send(table.g, table.q, "roll", 5));
  assert(send(table.g, table.q, "roll"));
  assert.equal(table.q.roll, 1);
});
test("sweeper cannot activate in transit and timeout releases navigation", (t) => {
  t.mock.method(Math, "random", () => 0.55);
  const { g, p, q } = setup(),
    short = roads[4].path;
  p.direction = short[1];
  g.traps[short[3]] = "mine";
  assert(send(g, p, "roll"));
  assert.equal(p.remaining, 2);
  add(p, "sweeper");
  assert(!use(g, p, "sweeper"));
  assert(send(g, p, "resume", p.pos));
  assert.equal(p.pos, short[3]);
  assert.equal(p.cash, 14200);
  assert(use(g, p, "sweeper"));
  q.pos = path[1];
  q.direction = 0;
  add(q, "navigation");
  send(g, q, "roll", 0, "navigation");
  assert(q.navEnd);
  expire(g, q.navEnd);
  assert(!q.nav && !q.navEnd);
  assert.notEqual(q.visit, "navigate");
});
test("shuffle swaps direction without landing and black card cancels red", (t) => {
  t.mock.method(Math, "random", () => 0);
  const { g, p, q } = setup();
  q.pos = path[2];
  q.direction = path[3];
  g.traps[q.pos] = "mine";
  add(p, "shuffle");
  assert(use(g, p, "shuffle"));
  resolveCards(g, []);
  assert.equal(p.pos, path[2]);
  assert.equal(q.pos, 0);
  assert.equal(p.direction, path[3]);
  assert.equal(g.traps[p.pos], "mine");
  add(p, "red_stock");
  add(q, "black_stock");
  assert(use(g, p, "red_stock", 0));
  assert(use(g, q, "black_stock", 0));
  assert.equal(g.stocks[0].pending, 0);
});

test("physical items, coupons and policies have the agreed labels and traditional cards keep theirs", () => {
  const names = {
    4: "导航罗盘",
    8: "拾取磁铁",
    9: "人身保单",
    13: "购地补贴券",
    14: "免租券",
    15: "护身盾",
    16: "路障",
    17: "地雷",
    24: "地产保单",
    25: "涨价卡",
    27: "拆除卡",
    29: "红卡",
    30: "黑卡",
    32: "降价卡",
  };
  for (const [no, name] of Object.entries(names))
    assert.equal(deck.find((c) => c.no === Number(no)).name, name);
});
