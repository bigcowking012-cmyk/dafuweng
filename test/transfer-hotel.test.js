import test from "node:test";
import assert from "node:assert/strict";
import { setupGame, act, view, upgradeOpen } from "../public/game.js";
import {
  businesses,
  tiles,
  neighbors,
  menuDish,
  land,
  serviceFee,
} from "../public/city.js";
import { enqueue, beginSale, tickSale, bidPublic } from "../public/auction.js";

function fixture(kind = 0, lv = 3) {
  const g = setupGame(["甲", "乙"]);
  g.boxes = [];
  const [owner, guest] = g.players;
  const t = g.board.find((t) => t.big);
  Object.assign(t, { owner: 0, kind, lv });
  return { g, t, owner, guest };
}
test("both entrances, all seven venues: service once at arrival level before upgrading", () => {
  for (const kind of businesses.slice(0, 7).keys())
    for (const lv of [3, 4, 5]) {
      const { g, t, owner: p } = fixture(kind, lv);
      const gate =
        lv === 4
          ? tiles.findIndex((a, i) => a.parcel === t.parcel && i !== t.parcel)
          : t.parcel;
      Object.assign(p, {
        pos: neighbors[gate].find((i) => tiles[i].parcel !== t.parcel),
        direction: gate,
      });
      const send = (op, n, k) => act(g, p, { op, n, k, round: g.round }, 100);
      const cash = p.cash;
      assert(send("roll", 1));
      assert.equal(p.pos, gate);
      if (kind) {
        assert.equal(p.serviceNotice.level, lv);
        assert(!upgradeOpen(g, p));
        assert(!send("ready"));
        assert(!send("build", 0));
        assert(send("readLanding", p.landingReceipt));
      } else assert(!p.serviceNotice);
      assert.equal(upgradeOpen(g, p), lv < 5);
      if (lv === 5) {
        assert(!send("build", 0));
        continue;
      }
      if (lv === 4) assert(send("decline", 0, p.pos));
      assert(send("build", 0));
      assert(!send("build", 0));
      assert.equal(t.lv, lv + 1);
      assert.equal(cash - p.cash, lv === 3 ? 6300 : 8400);
      if (kind) assert.equal(p.serviceNotice.level, lv);
      const client = view(g, 0);
      assert.equal(client.board[t.parcel].lv, lv + 1);
    }
});
test("hotel shows its lobby or room, charges once and never serves a meal", (ctx) => {
  let face;
  ctx.mock.method(Math, "random", () => (face - 0.5) / 6);
  const scenes = new Set();
  for (let lv = 1; lv <= 5; lv++)
    for (face = 1; face <= 6; face++) {
      const { g, t, owner, guest } = fixture(0, lv);
      guest.pos = owner.pos = t.parcel;
      const cash = guest.cash,
        bank = owner.bank;
      land(g, owner);
      assert(!owner.serviceNotice);
      land(g, guest);
      const s = guest.serviceNotice;
      assert.equal(s.dish, undefined);
      assert.doesNotMatch(s.text + s.extra, /餐费|用餐/);
      assert.equal(s.hotelScene, face <= 3 ? "lobby" : "room");
      scenes.add(s.level + s.hotelScene);
      assert.equal(s.die, face);
      assert.equal(s.paid, 100 + 50 * face * lv);
      assert.equal(cash - guest.cash, s.paid);
      assert.equal(owner.bank - bank, s.paid);
      assert.equal(
        guest.stay ? guest.stay.until - g.round - 1 : 0,
        Math.floor((face - 1) / 2),
      );
      assert.equal(serviceFee(t, face), s.paid);
    }
  assert.equal(scenes.size, 10);
});
test("food court rolls once per diner, maps all 30 dishes and keeps the level price and bonus", (ctx) => {
  const dishes = new Set();
  let face = 1,
    rolls = 0;
  ctx.mock.method(Math, "random", () => {
    rolls++;
    return (face - 0.5) / 6;
  });
  for (let lv = 1; lv <= 5; lv++)
    for (face = 1; face <= 6; face++) {
      const { g, t, owner, guest } = fixture(5, lv);
      const bank = owner.bank;
      for (const p of [owner, guest]) {
        p.pos = t.parcel;
        const cash = p.cash;
        rolls = 0;
        land(g, p);
        const s = p.serviceNotice;
        assert.equal(rolls, 1);
        assert.equal(s.die, face);
        assert.equal(s.level, lv);
        assert.equal(s.dish, menuDish(lv, face));
        assert.equal(s.headline, s.dish);
        assert(s.text.includes(s.dish));
        assert.equal(s.hotelScene, undefined);
        assert.equal(
          s.paid,
          p === owner ? 0 : [500, 750, 1000, 1300, 1600][lv - 1],
        );
        assert.equal(cash - p.cash, s.paid);
        assert.equal(p.bonus, [2, 2, 3, 3, 4][lv - 1]);
        assert(!p.stay);
        dishes.add(s.dish);
      }
      assert.equal(owner.bank - bank, guest.serviceNotice.paid);
      assert.equal(g.payments.length, 1);
    }
  assert.equal(dishes.size, 30);
  assert.equal(menuDish(1, 1), "葱油拌面");
  assert.equal(menuDish(5, 6), "海湾龙虾焗伊面");
});
test("back-to-back public sales publish settled parcels, no duplicate charges", () => {
  const { g, t, guest } = fixture(),
    u = g.board.find((x) => x.big && x !== t);
  Object.assign(u, { owner: 0, lv: 3, kind: 1 });
  for (const x of [t, u]) enqueue(g, "forced_auction", g.players[0], [x]);
  beginSale(g, 0);
  let time = 0;
  for (const x of [t, u]) {
    const s = g.sale,
      cash = guest.cash;
    tickSale(g, (time += 5000));
    assert(
      bidPublic(g, guest, { op: "raisePublic", n: s.base, k: s.id }, time),
    );
    tickSale(g, (time += 15000));
    assert.equal(g.saleResult.site, x.parcel);
    assert.equal(g.saleResult.amount, s.base);
    assert.equal(x.owner, guest.id);
    tickSale(g, time);
    assert.equal(guest.cash, cash - s.base);
  }
});
