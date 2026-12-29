import { test } from "node:test";
import assert from "node:assert/strict";
import { act, setupGame as game, view, autoFinish } from "../public/game.js";
import { deck, cards, give, shopPrices } from "../public/deck.js";
import { enterOffice } from "../public/visits.js";
import { pictogram } from "../public/icons.js";
import { roads, tiles } from "../public/city.js";

function setup() {
  const g = game(["a", "b"]);
  g.boxes = [];
  const send = (p, op, n, k) => act(g, p, { op, n, k, round: g.round }, 100);
  return { g, send, p: g.players[0], q: g.players[1] };
}
test("public shops preserve road IDs and all 47 items have prices and distinct icons", () => {
  assert.deepEqual(
    tiles.flatMap((t, i) => (t.office === "shop" ? [i] : [])),
    [7, 123],
  );
  assert.equal(deck.length, 47);
  assert.deepEqual(
    Object.keys(shopPrices).sort(),
    deck.map((c) => c.id).sort(),
  );
  assert.equal(new Set(deck.map((c) => pictogram(c.id))).size, 47);
  for (const c of deck) {
    assert(shopPrices[c.id] > 0);
    assert(!pictogram(c.id).includes("undefined"));
  }
});
test("shelf counts and rarity boundaries are independent and allow duplicates", (t) => {
  const { p } = setup();
  const values = [0.999, 0.749, 0, 0.75, 0, 0.949, 0, 0.95, 0, 0.99, 0];
  t.mock.method(Math, "random", () => values.shift() ?? 0);
  enterOffice(p, "shop");
  assert.deepEqual(
    p.shelf.map((s) => deck[s.index].tier),
    [0, 1, 1, 2, 2],
  );
  assert.equal(p.shelf[1].index, p.shelf[2].index);
  for (const [r, n] of [
    [0, 3],
    [0.5, 4],
  ]) {
    values.push(r);
    enterOffice(p, "shop");
    assert.equal(p.shelf.length, n);
    assert(p.shelf.every((s) => s.index === p.shelf[0].index));
  }
});
test("stop: private purchase once per slot and exact amount", () => {
  const { g, send, p, q } = setup();
  for (const a of [p, q]) {
    assert(send(a, "direction", 4));
    assert(send(a, "roll", 4));
    assert.equal(a.visit, "bank");
    assert(send(a, "resume", a.pos));
    assert.equal(a.pos, 7);
    assert.equal(a.remaining, 0);
    assert.equal(a.visit, "shop");
  }
  const serial = p.shopSerial,
    i = p.shelf[0].index,
    price = shopPrices[deck[i].id],
    count = p.cards[i] || 0,
    bank = p.bank;
  p.cash = price - 1;
  assert(!send(p, "buyItem", 0, serial));
  assert.equal(p.cash, price - 1);
  p.cash++;
  assert(!send(p, "buyItem", 0, serial - 1));
  assert(!send(p, "buyItem", -1, serial));
  assert(send(p, "buyItem", 0, serial));
  assert(!send(p, "buyItem", 0, serial));
  assert.equal(p.cash, 0);
  assert.equal(p.bank, bank);
  assert.equal(p.cards[i], count + 1);
  assert.equal(p.ledger[0].cash, -price);
  assert(!q.shelf[0].sold);
  assert.deepEqual(view(g, p.id).players[p.id].shelf, p.shelf);
  for (const key of ["shelf", "shopSerial", "ledger"])
    assert(!(key in view(g, q.id).players[p.id]));
  assert(!send(p, "resume", 7));
  assert(send(p, "ready"));
  assert.equal(p.remaining, 0);
  assert(!send(p, "buyItem", 1, serial));
  const cash = q.cash;
  autoFinish(g, q);
  assert.equal(q.pos, p.pos);
  assert.equal(q.cash, cash);
  assert.equal(q.visit, null);
});
test("promenade stop, stay, and teleport distinguish real visits from relocation", (t) => {
  const { g, send, p, q } = setup();
  const way = roads[6].path,
    i = way.indexOf(123);
  Object.assign(p, { pos: way[i - 1], from: way[i - 2] });
  assert(send(p, "roll", 1));
  assert.equal(p.pos, 123);
  assert.equal(p.remaining, 0);
  assert.equal(p.visit, "shop");
  const old = p.shopSerial;
  p.cash = 30000;
  for (const k of p.shelf.keys()) assert(send(p, "buyItem", k, old));
  assert(send(p, "ready"));
  assert(!send(p, "buyItem", 0, old));
  Object.assign(p, { roll: 0, ready: false, moveId: "" });
  give(p, cards.stay);
  assert(send(p, "roll", null, "stay"));
  assert.equal(p.shopSerial, old + 1);
  assert(!send(p, "buyItem", 0, old));
  assert(p.shelf.every((s) => !s.sold));
  give(q, cards.teleport);
  t.mock.method(Math, "random", () => 6.5 / (tiles.length - 1));
  assert(send(q, "roll", null, "teleport"));
  assert.equal(q.pos, 7);
  assert.equal(q.visit, null);
  assert(!q.shelf);
});

test("both shops are transparent in transit, including the promenade", (t) => {
  t.mock.method(Math, "random", () => 0);
  for (const [j, id] of [
    [0, 7],
    [6, 123],
  ]) {
    const { p, send } = setup(),
      path = roads[j].path,
      i = path.indexOf(id);
    Object.assign(p, { pos: path[i - 1], from: path[i - 2] });
    assert(send(p, "roll", 2));
    assert.equal(p.pos, path[i + 1]);
    assert(!p.visit && !p.shelf && !p.shopSerial);
    assert(!send(p, "buyItem", 0, 1));
  }
});
