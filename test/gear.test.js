import { fixedFunds as game } from "../fixtures/funds.js";
import test from "node:test";
import assert from "node:assert/strict";
import { act, view, expire, autoFinish } from "../public/game.js";
import { tiles, land } from "../public/city.js";
import { cards, deck, give, shopPrices, anecdotes } from "../public/deck.js";
import { chargeSteps, openDay, models } from "../public/gear.js";
import { resolveCards } from "../public/actions.js";
import { hurt, openBox, fate } from "../public/encounters.js";
import { enterOffice, refill } from "../public/visits.js";

function start() {
  const g = game(["A", "B"]),
    [p, q] = g.players;
  g.boxes = [];
  g.drops = {};
  const send = (op, n, k, t = 1) => act(g, p, { op, n, k, round: g.round }, t);
  const use = (id, k) => {
    give(p, cards[id]);
    return send("card", cards[id], k);
  };
  return { g, p, q, send, use };
}
test("all inventory entries have stories and both models offer four cosmetics", () => {
  assert.equal(new Set(deck.map((c) => anecdotes[c.no])).size, 47);
  assert(deck.every((c) => anecdotes[c.no]));
  assert.deepEqual(
    Object.values(models).map((a) => a.length),
    [4, 4],
  );
  assert.deepEqual(
    tiles.flatMap((t, i) => (t.base === "charge" ? [i] : [])),
    [18, 63],
  );
  assert.equal(tiles.length, 138);
});
test("charge stations draw one fee die, keep the paid steps for exactly one roll and no stacking on resume", (t) => {
  t.mock.method(Math, "random", () => 0.55);
  for (const id of ["car", "ebike"])
    for (const drive of [0, 1]) {
      const { g, p, send, use } = start();
      p.pos = 17;
      p.direction = 18;
      assert(use(id, 2));
      assert(send("drive", drive));
      assert(send("skin", 1));
      assert(send("roll", 1));
      assert.equal(p.cash, 14800);
      assert.equal(p.pos, 18);
      assert.equal(chargeSteps(g, p), 0);
      assert.equal(p.charge.steps, 4);
      assert(send("drive", 1 - drive));
      assert.equal(p.roll, 1);
      assert(send("drive", drive));
      assert(!send("roll", 1));
      g.round++;
      p.roll = 0;
      p.pos = 0;
      p.direction = 4;
      p.from = null;
      assert.equal(chargeSteps(g, p), 4);
      assert(send("roll"));
      assert.equal(p.roll, 8 + (drive ? (id === "car" ? 4 : 3) : 0));
      assert.equal(p.visit, "bank");
      assert.equal(chargeSteps(g, p), 0);
      assert(send("resume", 5));
      assert.equal(p.route.length, p.roll - 2);
      assert(!send("resume", 5));
      assert.equal(p.vehicle.skin, 1);
    }
});
test("walking, inventory only and driving past a station are free, turtle overrides bonuses", () => {
  for (const n of [1, 2]) {
    const { p, send } = start();
    p.pos = 62;
    p.direction = 63;
    give(p, cards.car);
    if (n === 2) p.vehicle = { id: "car", skin: 0 };
    assert(send("roll", n));
    assert.equal(p.cash, 15000);
    assert(!p.charge);
  }
  const { g, p, use, send } = start();
  p.turtle = g.round;
  p.charge = { day: g.round, steps: 6 };
  assert(use("ebike", 3));
  assert(send("roll"));
  assert.equal(p.roll, 1);
});
test("actual vehicle loss pays once alongside injury, shields block both, pure theft only pays vehicle", (t) => {
  for (const id of ["ebike", "car"]) {
    const { p, g, use } = start();
    p.cover = 10;
    assert(use(id, 0));
    give(p, cards.shield);
    assert(hurt(g, p, "mine", "A").blocked);
    assert(p.vehicle);
    assert.equal(p.bank, 12000);
    hurt(g, p, "mine", "B");
    hurt(g, p, "mine", "B");
    assert(!p.vehicle);
    assert.equal(p.cash, 14200);
    assert.equal(p.bank, 12800 + shopPrices[id]);
    assert.equal(g.insurance.claims, 800 + shopPrices[id]);
  }
  const { g, p, use } = start();
  assert(use("car", 0));
  p.cover = 8;
  const seq = [0.71, 0, 0];
  t.mock.method(Math, "random", () => seq.shift() ?? 0);
  fate(g, p, 1);
  assert.equal(p.journal[0].id, "vehicle_loss");
  assert(!p.vehicle);
  assert.equal(p.bank, 13600);
});
test("small die, junction braking and home skip effects", (t) => {
  t.mock.method(Math, "random", () => 0.9);
  for (const [id, n] of [
    ["tiny_dice", 3],
    ["brake", 1],
  ]) {
    const { p, send } = start();
    p.pos = 15;
    p.from = 16;
    give(p, cards[id]);
    assert(send("roll", 0, id));
    assert.equal(p.dice[0], id === "brake" ? 6 : 3);
    assert.equal(p.route.length, n);
  }
  const { g, p, send } = start();
  give(p, cards.home);
  g.boxes = [4];
  g.traps[4] = "mine";
  assert(!send("roll", 4, "home"));
  Object.assign(g.board[4], { owner: 0, lv: 2 });
  assert(send("roll", 4, "home"));
  assert.equal(p.pos, 4);
  assert(p.managed);
  assert(!p.visit);
  assert.equal(g.boxes.length, 1);
  assert.equal(g.traps[4], "mine");
});
test("net reserves active slot and only spends for a pass-through pickup", () => {
  for (const block of [true, false]) {
    const { g, p, send, use } = start();
    p.direction = 4;
    g.boxes = [4, 5, 6];
    for (const i of g.boxes) g.drops[i] = { card: "tiny_dice" };
    if (block) g.traps[4] = "roadblock";
    assert(use("net"));
    assert(!send("roll", 0, "stay"));
    assert(send("roll", 3));
    if (!block) assert(send("resume", 5));
    assert.equal(p.cards[cards.net], +block);
    assert.equal(p.active, !block);
    assert.equal(p.cards[cards.tiny_dice], block ? 1 : 2);
    assert(g.boxes.includes(5));
  }
});
test("bell protects sold slots and old quote, envelope transfers only available cash", () => {
  const { g, p, send, use } = start();
  p.pos = 7;
  p.roll = 4;
  enterOffice(p, "shop");
  const token = p.shopSerial;
  assert(send("buyItem", 0, token));
  assert(use("bell"));
  assert(p.shelf[0].sold);
  assert(!send("buyItem", 1, token));
  p.active = false;
  assert(!use("bell"));
  const total = p.cash + p.bank;
  assert(!use("mail", p.cash + 1));
  assert(use("mail", 120));
  assert.equal(p.cash + p.bank, total);
  assert.equal(p.bank, 12120);
});
test("checkout and crane require eligible buildings and consume one management action on both sites", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, p, use, send } = start();
  const hotel = g.board.find((t) => t.big);
  Object.assign(hotel, { lv: 3, owner: 1, kind: 0 });
  p.pos = hotel.parcel;
  land(g, p);
  assert.match(p.serviceNotice.headline, /入住酒店/);
  const paid = p.cash;
  assert(!use("checkout"));
  g.round++;
  assert(use("checkout"));
  assert.equal(p.cash, paid);
  assert(!p.stay);
  assert(send("roll", 1));
  const a = g.board[4],
    b = g.board[5];
  p.active = false;
  p.remaining = 0;
  Object.assign(a, { owner: 0, lv: 5 });
  b.owner = 0;
  b.queued = true;
  const key = a.parcel * g.board.length + b.parcel;
  assert(!use("crane", key));
  b.queued = false;
  assert(use("crane", key));
  assert.deepEqual([a.lv, b.lv, a.changed, b.changed], [0, 5, 2, 2]);
  p.active = false;
  assert(!use("crane", 5 * g.board.length + 4));
});
test("mirror result survives reconnect, deadlines choose exactly once, default on forced finish", () => {
  for (const auto of ["expire", "finish", "manual"]) {
    const { g, p, send } = start();
    give(p, cards.mirror);
    p.direction = 4;
    assert(send("roll", 0, "mirror"));
    const { end, options } = p.choice;
    assert.equal(options[0] + options[1], 7);
    assert.deepEqual(view(g, 0).players[0].choice.options, options);
    assert(!view(g, 1).players[0].choice);
    assert(!send("roll"));
    assert(!send("ready"));
    assert(!send("choose", 0, end + 1));
    if (auto === "expire") expire(g, end);
    else if (auto === "finish") autoFinish(g, p, 5);
    else assert(send("choose", 1, end));
    assert.equal(p.dice[0], options[+(auto === "manual")]);
    assert(!send("choose", 1, end));
    assert(!p.choice);
  }
});
test("barter cannot spend last copy, preserves rarity, and delivers exactly once", () => {
  const { g, p, send, use } = start();
  assert(!use("barter", 0));
  give(p, 0);
  assert(use("barter", 0));
  const { end, options } = p.choice;
  assert(
    options.every((i) => deck[i].tier === 1 && i !== 0 && i !== cards.barter),
  );
  assert.notEqual(...options);
  assert.equal(p.cards[0], 1);
  expire(g, end);
  assert(!send("choose", 1, end));
  assert.equal(p.cards[options[0]], 1);
});
test("reverse respects forks and the two temporary drops do not replace ordinary items", () => {
  const { g, p, q, use } = start();
  p.pos = 4;
  p.from = 0;
  q.from = 4;
  assert(use("reverse"));
  give(q, cards.airdrop);
  assert(act(g, q, { op: "card", n: cards.airdrop, round: g.round }));
  assert(!g.boxes.length);
  resolveCards(g, []);
  g.round++;
  openDay(g);
  assert.equal(p.direction, 0);
  assert.equal(q.from, 4);
  assert.equal(g.boxes.length, 2);
  const [a, b] = g.boxes;
  assert.notEqual(tiles[a].d, tiles[b].d);
  assert.equal(deck[cards[g.drops[a].card]].tier, 1);
  g.round++;
  refill(g);
  assert.equal(g.boxes.length, 6);
  assert(openBox(g, q, a));
  assert(!openBox(g, p, a));
  g.round = 5;
  openDay(g);
  assert.equal(g.boxes.length, 4);
  assert(!g.airdrop);
  assert(!g.drops[b]);
});
