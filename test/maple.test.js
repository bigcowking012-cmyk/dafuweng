import test from "node:test";
import assert from "node:assert/strict";
import { game, setupGame, act, nextDay, extend, view } from "../public/game.js";
import {
  cityFor,
  exits,
  land,
  parcel,
  walk,
  displayCity,
} from "../public/city.js";
import { cityEncounter, fate, openBox } from "../public/encounters.js";
import { closeDay, refill, enterOffice } from "../public/visits.js";
import { tell, letters } from "../public/stories.js";
import {
  cards,
  deck,
  weightedCard,
  give,
  fates,
  drawCard,
} from "../public/deck.js";
import { shelfItem, useGear } from "../public/gear.js";
const room = () => setupGame(["陶小釉", "丁灯"], 300, [11, 12], "maple", 1);
const send = (g, p, op, n, k) => act(g, p, { round: g.round, op, n, k });
function rolls(t) {
  let values = [];
  t.mock.method(Math, "random", () => values.shift() ?? 0.5);
  return (...seq) => {
    values = seq;
  };
}
test("interleaved cities have independent roads, entrances, lots and opening gates", () => {
  const maple = room(),
    bay = setupGame(["甲", "乙"]);
  for (const g of [maple, bay]) {
    const city = cityFor(g),
      { neighbors, tiles, roads } = city;
    const second = g === maple;
    assert.equal(tiles.length, second ? 148 : 138);
    assert.equal(g.board.filter((t) => t.price).length, 89);
    assert.equal(g.board.filter((t) => t.office === "bank").length, 2);
    assert.equal(g.board[g.players[0].pos].base, "start");
    assert.equal(neighbors.filter((x) => x.length > 2).length, second ? 6 : 4);
    const seen = new Set([0]);
    for (const v of seen)
      for (const u of neighbors[v]) {
        seen.add(u);
        assert(neighbors[u].includes(v));
        assert(Number.isFinite(city.roadPoint(v, u, 0.5).x));
      }
    assert.equal(seen.size, tiles.length);
    for (const t of g.board.filter((t) => t.big))
      assert.equal(tiles.filter((x) => x.parcel === t.parcel).length, 2);
    for (const [i, v] of tiles.entries())
      assert.equal(g.board[parcel(i, g)].parcel, v.parcel);
    for (const { path } of roads) assert(path.every((v) => tiles[v]));
  }
  displayCity(maple);
  try {
    assert.equal(parcel(129, bay), 8);
    assert.equal(parcel(129, maple), 129);
    const p = bay.players[0];
    p.direction = 4;
    assert(send(bay, p, "roll", 2));
    assert.equal(p.visit, "bank");
  } finally {
    displayCity(bay);
  }
  const p = maple.players[0];
  assert(!exits(p).includes(4));
  p.direction = 15;
  assert(send(maple, p, "roll", 2));
  assert.equal(p.visit, "bank");
  assert.equal(maple.board[p.pos].name, "纸伞巷2号");
  assert.equal(view(maple, 1).mapId, "maple");
  for (const road of cityFor(maple).roads.slice(7)) {
    const from = { mapId: "maple", pos: road.path[0], direction: road.path[1] };
    assert.deepEqual(walk(from, 6), road.path.slice(1));
    assert.equal(exits(from).length, 2);
  }
});
test("maple procession serial returns twice without changing rewards", () => {
  const g = room(),
    p = g.players[0],
    cash = p.cash;
  const card = tell(
    g,
    p,
    { id: "found_item", key: "demo", tone: 0 },
    { site: 117 },
  );
  assert.equal(card.part, 1);
  assert.match(card.title, /捞灯/);
  for (const day of [2, 3, 3, 6]) {
    g.round = day;
    letters(g, p);
  }
  assert.deepEqual(
    p.journal.map((c) => c.part),
    [3, 2, 1],
  );
  assert.equal(p.cash, cash);
});
test("first day, normal dawn and extension roll once, not at closing or on reconnect", (t) => {
  t.mock.method(Math, "random", () => 0);
  const g = game(["甲", "乙"], 2);
  assert.equal(g.headlines[0].day, 1);
  closeDay(g);
  nextDay(g);
  closeDay(g);
  view(g, 1);
  cityEncounter(g);
  assert.deepEqual(
    g.headlines.map((x) => x.day),
    [2, 1],
  );
  g.over = true;
  assert(extend(g, 2));
  assert(!extend(g, 2));
  assert.deepEqual(
    g.headlines.map((x) => x.day),
    [3, 2, 1],
  );
});
test("morning injury prevents another random fall and keeps released players out of the draw", (t) => {
  const r = rolls(t),
    g = room(),
    [p, q] = g.players;
  q.released = { day: 1 };
  r(0, 0.99, 0.5, 0);
  assert.equal(cityEncounter(g).id, "fall");
  assert.equal(p.hurtDay, 1);
  const tier = fates.find((a) => a.id === "fall").tier,
    pool = fates.filter((a) => a.tier === tier);
  r(
    [0, 0.8, 0.99][tier],
    (pool.findIndex((a) => a.id === "fall") + 0.5) / pool.length,
  );
  fate(g, p);
  assert(!p.stay);
  assert(!["fall", "crash"].includes(p.fate.id));
});
test("independent sweep allows repeated use, removes gifts, air drops and traps exactly once", (t) => {
  const g = room(),
    [p, q] = g.players;
  t.mock.method(Math, "random", () => 0.1);
  p.direction = 114;
  const path = walk({ ...p }, 9);
  g.boxes = [1, path[0], path[1], path[8]];
  g.drops = {
    [path[0]]: { card: "home" },
    [path[1]]: { card: null },
    [path[8]]: { card: "mine", until: 3 },
  };
  g.airdrop = { items: [{ pos: path[8], card: "mine" }], start: 1, end: 3 };
  g.traps = { [path[0]]: "roadblock", [path[8]]: "mine", 1: "roadblock" };
  give(p, cards.sweeper, 2);
  const cash = p.cash;
  assert(send(g, p, "card", cards.sweeper));
  assert(send(g, p, "card", cards.sweeper));
  assert.equal(p.cards[cards.sweeper], 0);
  assert.deepEqual(
    [p.pos, p.direction, p.from, p.cash, p.roll],
    [1, 114, null, cash, 0],
  );
  assert.deepEqual(g.boxes, [1]);
  assert.deepEqual(g.traps, { 1: "roadblock" });
  assert(!g.airdrop);
  assert(!p.reward && !openBox(g, q, path[0]));
  assert.deepEqual(
    view(g, 1).sweeps[0].steps.map((s) => s.pos),
    path,
  );
  assert(send(g, p, "roll", 1));
  assert(!send(g, p, "reserve", 0, "sweeper"));
  assert(!p.visit && !p.reward);
});
test("all 21 rare tickets and filtered draws keep stable ids", () => {
  const pool = deck.filter((c) => c.tier === 1);
  const bins = Array.from(
    { length: 21 },
    (_, i) => weightedCard(pool, () => (i + 0.5) / 21).id,
  );
  for (const c of pool)
    assert.equal(
      bins.filter((id) => id === c.id).length,
      ["mine", "roadblock"].includes(c.id) ? 2 : 1,
    );
  assert.equal(weightedCard(pool.slice(5, 8), () => 0.39).id, "roadblock");
});
test("road, box, store, bell, airdrop, barter, mall, lab, morning gift and fate use the weighted tier", (t) => {
  const r = rolls(t),
    g = room(),
    p = g.players[0],
    pick = 8.5 / 21;
  const first = cards.mine;
  r(pick);
  assert.equal(drawCard(p, 1).index, first);
  g.boxes = [];
  g.drops = {};
  r(0.1, 0, 0.73, pick);
  refill(g);
  assert.equal(g.drops[g.boxes[0]].card, "mine");
  const i = g.boxes[0];
  g.drops[i].card = null;
  r(0.74, pick);
  openBox(g, p, i);
  assert.equal(p.reward.kind, first);
  r(0.81, pick);
  assert.equal(shelfItem().index, first);
  enterOffice(p, "shop");
  r(0.81, pick);
  useGear(g, p, "bell");
  assert.equal(p.shelf[0].index, first);
  r(0.1, 0.1, pick, 0.1, 0.1, pick);
  useGear(g, p, "airdrop");
  assert(g.airdrop.items.every((x) => x.card === "mine"));
  r(8.5 / 19, 0);
  useGear(g, p, "barter", cards.home, 1000);
  assert.equal(p.choice.options[0], first);
  assert.equal(new Set(p.choice.options).size, 2);
  delete p.choice;
  const lot = g.board.find((t) => t.big);
  p.pos = lot.parcel;
  for (const kind of [1, 3]) {
    Object.assign(lot, { kind, owner: 1, lv: 1 });
    r(0.5, 0.86, pick);
    land(g, p);
    assert.equal(p.cardFX.at(-1).index, first);
  }
  r(0, 0, 0, 0.3, pick, 0);
  cityEncounter(g);
  assert.equal(p.cardFX.at(-2).index, first);
  const event = fates.find((c) => c.id === "rare_card"),
    pool = fates.filter((x) => x.tier === event.tier);
  r(
    [0, 0.8, 0.99][event.tier],
    (pool.indexOf(event) + 0.5) / pool.length,
    pick,
  );
  fate(g, p);
  assert.equal(p.fate.id, "rare_card");
  assert.equal(p.cardFX.at(-1).index, first);
});
test("repeat correction and previous bank visit cannot debit again", () => {
  const g = room(),
    p = g.players[0];
  Object.assign(p, { cash: -600, roll: 1, managed: true, pos: 16 });
  enterOffice(p, "bank");
  const request = {
    op: "transfer",
    n: -200,
    k: p.bankSerial,
    revision: 0,
    round: 1,
  };
  assert(act(g, p, request));
  assert.equal(p.visit, "bank");
  assert(!act(g, p, request));
  assert.equal(p.cash, -400);
  assert(act(g, p, { ...request, n: -400, revision: 1 }));
  assert.equal(p.visit, null);
  enterOffice(p, "bank");
  assert(!act(g, p, request));
  assert.equal(p.cash, 0);
});
