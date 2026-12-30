import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  setupGame,
  view,
  nightReached,
  buyRebate,
} from "../public/game.js";
import { fate } from "../public/encounters.js";
import { land, fee } from "../public/city.js";
import { cards, fates, give, deck } from "../public/deck.js";
import { pack, unpack } from "../public/saves.js";
import { roles } from "../public/roles.js";

function solo() {
  const g = setupGame(roles.slice(0, 4).map((r) => r.name));
  for (const q of g.players.slice(1)) q.auto = true;
  return g;
}
function draw(t, g, id) {
  const card = fates.find((c) => c.id === id),
    tier = fates.filter((c) => c.tier === card.tier);
  const seq = [
    [0, 0.8, 0.99][card.tier],
    (tier.indexOf(card) + 0.5) / tier.length,
  ];
  t.mock.method(Math, "random", () => seq.shift() ?? 0.52);
  fate(g, g.players[0]);
  assert.equal(g.players[0].fate.id, id);
  return g.players[0].journal[0];
}
test("sunset waits for movement, not offers, business at the destination or ready clicks", () => {
  const g = solo(),
    [p, q, r, s] = g.players;
  Object.assign(q, { roll: 3, visit: "bank", remaining: 2 });
  Object.assign(r, { stay: { type: "police", until: 3 } });
  Object.assign(s, { hotelDay: 1 });
  assert(!nightReached(g));
  p.roll = 3;
  assert(!nightReached(view(g, 0)));
  q.visit = "navigate";
  assert(!nightReached(g));
  q.remaining = 0;
  q.visit = "bank";
  assert(nightReached(view(g, 0)));
  assert(nightReached(view(g, 1)));
  p.roll = 0;
  p.choice = { id: "mirror" };
  assert(!nightReached(g));
  p.choice = { id: "barter" };
  p.roll = 1;
  p.moveId = "stay";
  assert(nightReached(g));
  p.moveId = "home";
  assert(nightReached(g));
  p.moveId = "teleport";
  assert(nightReached(g));
  q.roll = 0;
  q.visit = null;
  q.online = false;
  assert(!nightReached(g));
  q.stay = { type: "hospital", until: 2 };
  assert(nightReached(g));
});
test("a hotel guest can still leave after dark, also after restoring a save", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  for (const late of [false, true]) {
    const g = solo(),
      p = g.players[0];
    const hotel = g.board.find((t) => t.big);
    Object.assign(hotel, { lv: 3, owner: 1, kind: 0 });
    p.pos = hotel.parcel;
    land(g, p);
    g.round++;
    for (const q of g.players.slice(1)) q.roll = 3;
    if (!late) g.players[1].roll = 0;
    give(p, cards.checkout);
    assert.equal(nightReached(g), late);
    assert(act(g, p, { round: 2, op: "card", n: cards.checkout }));
    assert(!p.stay && !p.roll);
    assert.equal(nightReached(view(g, 1)), late);
    const saved = unpack(pack(g, {})).g;
    assert.equal(nightReached(saved), late);
    saved.players[0].direction = hotel.parcel - 1;
    assert(act(saved, saved.players[0], { op: "roll", round: 2, n: 1 }));
    saved.round++;
    saved.players[0].roll = 0;
    assert(!nightReached(saved));
  }
});
test("the tax slip stores the actual cash basis across later transactions and reloads", (t) => {
  const g = solo(),
    p = g.players[0];
  p.cash = 744;
  const c = draw(t, g, "cash_tax");
  assert.equal(c.title, "全城都听过你的声音");
  assert.equal(c.result, "现金 −22 元");
  assert.equal(p.cash, 722);
  assert(!p.notes.join("").includes("3%"));
  assert(!view(g, 1).players[0].journal);
  p.cash = 50000;
  const restored = unpack(pack(g, {})).g.players[0].journal[0];
  assert.deepEqual(
    [restored.basis.value, restored.basis.pct, restored.basis.cap],
    [744, 3, 900],
  );
  assert.equal(restored.result, c.result);
});
for (const id of ["rare_card", "shopping_discount"])
  test("reward retains the selected item without rule text: " + id, (t) => {
    const g = solo(),
      p = g.players[0];
    Object.assign(
      g.board.find((t) => t.big),
      { owner: 1, kind: 1, lv: 1 },
    );
    give(p, cards.net);
    const c = draw(t, g, id),
      item = deck[cards[c.items[0]]];
    assert.equal(c.items.length, 1);
    assert.equal(c.result, item.name + " ×1");
    assert(!p.notes.join("").includes(item.description));
    if (id === "shopping_discount") assert.equal(item.id, "consumption_coupon");
    else assert.equal(item.tier, 1);
  });
test("mall and research slips keep the draw, odds and actual payment separate", (t) => {
  let roll = 0.6;
  t.mock.method(Math, "random", () => roll);
  const g = solo(),
    p = g.players[0],
    lot = g.board.find((t) => t.big);
  for (const [kind, n] of [
    [1, 0.6],
    [3, 0.75],
    [3, 0.04],
  ]) {
    roll = n;
    Object.assign(lot, { owner: 1, lv: 1, kind });
    p.pos = lot.parcel;
    give(p, cards.consumption_coupon);
    const cash = p.cash;
    land(g, p);
    const s = p.serviceNotice;
    assert.equal(
      cash - p.cash,
      Math.floor(Math.round((fee(lot) * (30 + 20 * s.die)) / 100) / 2),
    );
    assert(s.payment.includes(cash - p.cash + " 元"));
    assert(s.odds.includes("稀有"));
    assert(!s.text.includes("业主成本"));
    if (n < 0.4) {
      assert.equal(s.items.length, 0);
      assert.match(s.result, /研发失败/);
    } else {
      const card = deck[cards[s.items[0]]];
      assert(s.result.includes(card.name));
      assert(!s.text.includes(card.description));
    }
  }
});
test("rebate examples follow the actual auction", () => {
  assert.deepEqual(
    [800, 1240, 2400, 3001].map(buyRebate),
    [800, 1000, 1200, 1500],
  );
});
