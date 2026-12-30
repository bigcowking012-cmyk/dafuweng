import { fixedFunds as game } from "../fixtures/funds.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  view,
  nextDay,
  expire,
  extend,
  finishStories,
} from "../public/game.js";
import { cards, deck, give, fates } from "../public/deck.js";
import {
  tiles,
  neighbors,
  land,
  policyPrices,
  rent,
  cost,
  fee,
} from "../public/city.js";
import { stockQuote } from "../public/economy.js";
import { refill } from "../public/visits.js";
import { pairs, offer } from "../public/exchange.js";
import {
  cityEncounter,
  hurt,
  openBox,
  progress,
  fate,
} from "../public/encounters.js";
import { admit, resting } from "../public/stays.js";
import { newWeek } from "../public/seasons.js";
import { tell, letters } from "../public/stories.js";
import { list, news, base } from "../public/story-data.js";
import { enqueue, beginSale, tickSale, bidPublic } from "../public/auction.js";
const room = () => game(["甲", "乙", "丙"]);
const setup = () => {
  const g = room(),
    [p, q, r] = g.players;
  return { g, p, q, r };
};
const send = (g, p, op, n, k) => act(g, p, { round: g.round, op, n, k }, 101);
const setRolls = (t) => {
  let rolls = [];
  t.mock.method(Math, "random", () => rolls.shift() ?? 0.5);
  return (...a) => {
    rolls = a;
  };
};
test("128 unique openings, 34 followups and 10 news items resolve against real rules", () => {
  assert.deepEqual(Object.keys(base).sort(), fates.map((x) => x.id).sort());
  assert.equal(
    new Set([...Object.keys(base), ...list.map((s) => s.id)]).size,
    128,
  );
  assert.equal(list.flatMap((s) => s.next || []).length, 34);
  assert.equal(Object.keys(news).length, 10);
  for (const s of list) assert(base[s.key] && s.body && s.title);
});
test("personal news is drawn once per room, including on day five, with no forced event", (t) => {
  const rolls = setRolls(t);
  for (const [idx, id] of Object.keys(news).entries()) {
    const { g, p, q } = setup();
    g.round = 5;
    p.cover = 5;
    Object.assign(
      g.board.find((a) => a.price),
      { owner: 0, lv: 3 },
    );
    rolls(
      0.0299,
      0,
      [0.39, 0.79, 0.99][Math.floor(idx / 4)],
      ((idx % 4) + 0.5) / (idx >= 8 ? 2 : 4),
    );
    const card = cityEncounter(g);
    assert.equal(card.id, id);
    assert(!card.body.includes("{"));
    assert.equal(view(g, 1).headlines[0].result, card.result);
    const after = [p.cash, p.bank];
    assert(!p.stay);
    if (["fall", "crash"].includes(id)) {
      assert.equal(p.cash + p.bank, 27000);
      assert.equal(p.bank, id === "fall" ? 13000 : 14000);
    }
    if (id === "property_service") assert.equal(p.bank, 10600);
    if (idx >= 8) assert.equal(p.cash + p.bank, 27000);
    assert.equal(q.bank, 12000);
    cityEncounter(g);
    assert.deepEqual([p.cash, p.bank], after);
    assert.equal(g.headlines.length, 1);
  }
  const g = room();
  g.round = 5;
  rolls(0.03);
  assert(!cityEncounter(g));
  g.round++;
  for (const p of g.players) admit(g, p, "hospital", 2);
  rolls(0);
  assert(!cityEncounter(g));
});
test("shield stops a city injury or fate before insurance, repeated IDs do nothing", (t) => {
  const { g, p } = setup();
  p.cover = 4;
  give(p, cards.shield, 2);
  setRolls(t)(0, 0, 0.5, 0);
  const headline = cityEncounter(g);
  assert.match(headline.result, /护身盾/);
  assert.match(headline.body, /避开了险情/);
  assert.equal(headline.blocked, true);
  assert.equal(headline.covered, false);
  assert(hurt(g, p, "crash", "one", "fate").blocked);
  assert(!hurt(g, p, "crash", "one", "fate"));
  assert(!p.stay);
  assert.equal(g.insurance.claims, 0);
});
test("resting guests trade both new securities, collect rent, play insurance, leave at the gate", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  for (const type of ["police", "hospital", "hotel"]) {
    const { g, p, q } = setup();
    if (type === "hotel") {
      const site = g.board.find((t) => t.big);
      Object.assign(site, { owner: 1, lv: 1, kind: 0 });
      p.pos = site.parcel;
      land(g, p);
    } else admit(g, p, type, type === "police" ? 3 : 1);
    const { gate, until } = p.stay;
    nextDay(g);
    assert(resting(g, p));
    assert(!send(g, p, "roll"));
    give(p, cards.insurance);
    assert(send(g, p, "card", cards.insurance));
    const start = p.bank;
    for (const i of [2, 3])
      assert(
        act(g, p, {
          round: g.round,
          op: "stockTrade",
          k: "s" + i,
          n: 1,
          ...stockQuote(g, p, g.stocks[i]),
        }),
      );
    assert.equal(p.bank, start - 2060);
    assert.equal(p.fills[0].rate, 300);
    const site = g.board.find((t) => t.price && !t.big);
    site.owner = 0;
    q.pos = site.parcel;
    land(g, q);
    assert.equal(p.bank, start - 2060 + fee(site));
    assert(send(g, p, "ready"));
    g.round = until - 1;
    nextDay(g);
    assert(!p.stay);
    assert.equal(p.pos, gate);
    assert.equal(p.released.type, type);
  }
});
test("same street rent uses policy and best personal bonus, first construction exempt from surcharge", (t) => {
  const { g } = setup(),
    a = g.board.find((t) => t.price && !t.big),
    b = g.board.find(
      (t) => t !== a && t.street === a.street && t.price && !t.big,
    );
  for (const x of [a, b]) Object.assign(x, { owner: 0, normal: 1000 });
  g.round = 8;
  const s = g.streets[a.street];
  s.raise = { 0: 10 };
  s.promo = { 0: { start: 8, end: 10 } };
  g.policy = { type: "rent", district: a.d, pct: 15 };
  policyPrices(g);
  assert.equal(rent(a, g), 467);
  delete s.raise;
  policyPrices(g);
  assert.equal(rent(a, g), 404);
  setRolls(t)(0, 0, 0);
  newWeek(g);
  policyPrices(g);
  assert.equal(cost(a), 765);
  assert.equal(g.policy.end, 14);
  g.policy = { type: "build", pct: 15, id: "material_shortage" };
  b.lv = 1;
  policyPrices(g);
  assert.equal(cost(a), 900);
  assert.equal(cost(b), 1380);
  g.round = 15;
  newWeek(g);
  assert(!g.policy);
});
test("swap hides votes, requires both consents and expires on timeout, refusal or a property change", () => {
  for (const mode of ["agree", "decline", "change", "timeout"]) {
    const { g, p, q } = setup(),
      a = g.board.find((t) => t.price && !t.big),
      b = g.board.find((t) => t.price && !t.big && t.street !== a.street);
    Object.assign(a, { owner: 0, price: 1200 });
    Object.assign(b, { owner: 1, price: 1200 });
    offer(g, pairs(g, p), {}, 100);
    const k = g.swap.end;
    assert(!view(g, 2).swap);
    assert(send(g, p, "swap", 1, k));
    assert.equal(view(g, 1).swap.votes, undefined);
    assert(!send(g, p, "swap", 0, k));
    if (mode === "change") b.lv++;
    if (mode === "timeout") expire(g, k);
    else assert(send(g, q, "swap", Number(mode !== "decline"), k));
    assert(!g.swap);
    assert.deepEqual([a.owner, b.owner], mode === "agree" ? [1, 0] : [0, 1]);
  }
});
test("vacant land sale can be sold or left vacant without paying an imaginary seller", () => {
  for (const sold of [true, false]) {
    const { g, p } = setup(),
      a = g.board.find((t) => t.price && !t.big);
    enqueue(g, "vacant_land_auction", p, [a]);
    beginSale(g, 10);
    tickSale(g, 5010);
    if (sold)
      assert(
        bidPublic(g, p, { op: "raisePublic", n: a.price, k: g.sale.id }, 5020),
      );
    tickSale(g, 30000);
    assert(!g.sale);
    assert.equal(a.owner, sold ? 0 : -1);
    assert.equal(p.cash, 15000 - (sold ? a.price : 0));
    assert.equal(p.bank, 12000);
  }
});
test("road supply locks public cards until first pickup, stale pickup keeps its card", (t) => {
  const rolls = setRolls(t);
  for (const tier of [0, 1, 2, null]) {
    const { g, p, q } = setup();
    g.boxes = [];
    g.drops = {};
    rolls(0, tier === null ? 0.9 : 0.89, [0.59, 0.6, 0.94][tier] || 0, 0);
    refill(g);
    const i = g.boxes[0],
      id = g.drops[i].card;
    assert.equal(id == null ? null : deck[cards[id]].tier, tier);
    const visible = structuredClone(view(g, 1).drops[i]);
    g.round = 3;
    refill(g);
    assert.deepEqual(g.drops[i], visible);
    q.pos = neighbors[i][0];
    give(q, cards.pickup);
    assert(openBox(g, p, i));
    assert.equal(p.reward.hidden, tier === null);
    if (id) assert.equal(p.reward.kind, cards[id]);
    assert(!openBox(g, q, i));
    assert(!send(g, q, "card", cards.pickup, i));
    assert.equal(q.cards[cards.pickup], 1);
  }
});
test("postcard and relay require actual different players and districts, pay only once", () => {
  const { g, p, q, r } = setup();
  g.round = 2;
  p.postcard = 6;
  const park = tiles.find((t) => t.base === "park");
  progress(g, p, park);
  progress(g, p, park);
  assert.equal(p.cash, 15350);
  g.relay = { start: 2, end: 6, visits: [] };
  const a = g.board.find((t) => t.price && !t.big),
    b = g.board.find((t) => t.price && !t.big && t.d !== a.d);
  progress(g, p, a);
  progress(g, p, b);
  assert(g.relay);
  progress(g, q, b);
  assert(!g.relay);
  progress(g, q, a);
  assert.equal(r.cardFX.length, 1);
});
test("same bonus effect with base, A01 or S04 pays once and never leaks the journal", (t) => {
  const rolls = setRolls(t);
  for (const target of ["bonus", "A01", "S04"]) {
    const { g, p } = setup(),
      tier = fates.filter((x) => x.tier === 0);
    p.readStories = [
      "bonus",
      ...list.filter((x) => x.key === "bonus").map((x) => x.id),
    ].filter((x) => x !== target);
    rolls(
      0.2,
      (tier.findIndex((x) => x.id === "bonus") + 0.1) / tier.length,
      0,
      0,
    );
    fate(g, p);
    assert.equal(p.fate.story, target);
    assert.equal(p.cash, 15800);
    assert(!view(g, 1).players[0].journal);
    if (target === "S04") {
      g.over = true;
      assert(extend(g, 1));
      admit(g, p, "hospital", 2);
      g.round = 4;
      letters(g, p);
      letters(g, p);
      assert.equal(p.journal.length, 2);
      g.over = true;
      finishStories(g);
      finishStories(g);
      assert.equal(p.journal.length, 3);
      assert.equal(g.round, 4);
      assert.equal(p.cash, 15800);
    }
  }
});
test("joint serial names real partners, all four alternate endings are exclusive", (t) => {
  const { g, p, q } = setup();
  setRolls(t)(0, 0);
  tell(g, p, { id: "neighbor_gift", key: "pair" }, { partner: q });
  assert.equal(q.serial.id, "S13");
  for (const actor of [p, q]) {
    letters(g, actor, true);
    letters(g, actor, true);
    assert.equal(actor.journal.length, 3);
  }
  for (const story of list.filter((x) => x.next?.[1].other)) {
    const endings = [false, true].map((flag) => {
      p.serial = { id: story.id, day: 1, step: 0, fields: {}, flag };
      letters(g, p, true);
      return p.journal[0].body;
    });
    assert.notEqual(...endings);
  }
});
