import assert from "node:assert/strict";
import test from "node:test";
import { act, setupGame, view } from "../public/game.js";
import { cityFor, exits, walk } from "../public/city.js";
import { ferryEdge } from "../public/river.js";
import { advance, insure, rules } from "../public/visits.js";
import { admit } from "../public/stays.js";
import { cityEncounter, progress } from "../public/encounters.js";
import { cards, give } from "../public/deck.js";
const room = () => setupGame(["同名", "同名", "丙"], 300, [], "maple");

test("river city has six real choices, distinct banks and 89 titles", () => {
  const g = room(),
    { start, roads, neighbors, tiles, streets, fronts, sites } = cityFor(g);
  assert.equal(g.roadVersion, 2);
  assert.equal(tiles.length, 148);
  assert.deepEqual(
    roads.map((r) => r.path.length - 1),
    [14, 17, 21, 20, 16, 24, 9, 18, 12],
  );
  assert.equal(roads[7].path[9], start);
  assert(!tiles[start].price);
  assert.equal(neighbors.filter((n) => n.length === 3).length, 6);
  assert.equal(g.board.filter((t) => t.big).length, 9);
  assert.equal(g.board.filter((t) => !t.big && t.price).length, 80);
  for (const d of [0, 1, 2, 3])
    assert.equal(streets.filter((s) => s.d === d && !s.big).length, 5);
  for (const r of roads)
    for (const path of [r.path, r.path.slice().reverse()]) {
      const p = {
        ...g.players[0],
        pos: path[0],
        from: null,
        direction: path[1],
      };
      assert.deepEqual(walk(p, path.length - 1), path.slice(1));
      assert.equal(exits(p).length, 2);
      assert(!exits(p).includes(p.from));
    }
  for (const i of [0, 3]) {
    const bank = roads
      .slice(i, i + 3)
      .flatMap((r) => r.path.map((k) => tiles[k]));
    assert.equal(bank.filter((t) => t.office === "bank").length, 1);
    assert(
      bank.some((t) => t.office === "shop") &&
        bank.some((t) => t.base === "charge"),
    );
  }
  const boxes = tiles
    .filter((t) => t.plot)
    .map((t) => t.plot)
    .concat(
      [...sites, ...fronts].map(([, x, y, w]) => ({ x, y, w, h: w * 0.8 })),
    );
  for (const a of boxes)
    for (const b of boxes)
      if (a !== b)
        assert(
          Math.abs(a.x - b.x) >= (a.w + b.w) / 2 ||
            Math.abs(a.y - b.y) >= (a.h + b.h) / 2,
        );
});

test("ferry is one step either way including vehicle, stop, continuation and navigation", () => {
  const g = room(),
    city = cityFor(g),
    [west, east] = city.docks;
  const path = city.roads[8].path;
  for (const r of [path, path.slice().reverse()]) {
    const p = g.players[0],
      i = r.findIndex((pos) => city.docks.includes(pos));
    Object.assign(p, {
      pos: r[i - 1],
      from: r[i - 2],
      remaining: 1,
      vehicle: { id: "car", skin: 2 },
    });
    const cash = p.cash;
    advance(g, p, 1);
    assert.equal(p.pos, r[i]);
    assert(ferryEdge(city, p.pos, r[i + 1]));
    p.remaining = 2;
    advance(g, p, 2);
    assert.deepEqual(p.route, r.slice(i + 1, i + 3));
    assert.equal(p.vehicle.skin, 2);
    assert.equal(p.cash, cash);
  }
  const q = g.players[1];
  Object.assign(q, {
    pos: west,
    from: path[path.indexOf(west) - 1],
    nav: true,
    remaining: 9,
  });
  advance(g, q, 3);
  assert.equal(q.route[0], east);
  assert.equal(q.visit, "navigate");
  assert.equal(q.pos, path.at(-1));
});

test("road hazards and sweeper cross via dock, civic stays respect layout version", () => {
  for (const type of ["mine", "roadblock", "sweeper"]) {
    const g = room(),
      p = g.players[0],
      city = cityFor(g),
      [a, b] = city.docks;
    p.pos = a;
    p.from = city.neighbors[a].find((j) => j !== b);
    g.traps[b] = type === "mine" ? type : "roadblock";
    if (type === "sweeper") {
      give(p, cards.sweeper);
      assert(act(g, p, { op: "card", n: cards.sweeper, round: 1 }));
      assert.equal(g.sweeps[0].steps[0].pos, b);
      assert.equal(p.pos, a);
    } else {
      p.remaining = 2;
      advance(g, p, 1);
      assert.deepEqual(p.route, [b]);
      assert.equal(p.remaining, 0);
    }
    assert(!g.traps[b]);
    for (const k of ["hospital", "police"]) {
      admit(g, p, k, 1);
      assert.equal(city.tiles[p.pos].civic, k);
    }
  }
  assert(!cityFor({ mapId: "maple" }).docks);
  assert.equal(cityFor({ mapId: "maple" }).start, 1);
});

test("insurance receipt follows one actual debit and extension, private even with equal names", (t) => {
  const g = room(),
    p = g.players[0];
  t.mock.method(Math, "random", () => 0.4);
  const cash = p.cash,
    pos = p.pos;
  for (const start of [1, 16]) {
    p.visit = "insurance";
    assert(insure(g, p));
    assert(!insure(g, p));
    assert.equal(p.policy.die, 3);
    assert.equal(p.policy.start, start);
    assert.equal(p.cover, start + 14);
    assert.equal(p.policy.until, p.cover);
    assert.equal(view(g, 1).players[0].policy, undefined);
  }
  assert.equal(p.cash, cash - 30 * rules.premium);
  assert.equal(p.pos, pos);
  assert.equal(p.roll, 0);
  const q = g.players[1];
  q.visit = "insurance";
  q.pos = g.board.find((t) => t.office === "insurance").parcel;
  q.roll = 1;
  assert(!act(g, q, { op: "ready", round: 1 }));
  assert(act(g, q, { op: "decline", k: q.pos, round: 1 }));
  assert(act(g, q, { op: "readLanding", n: q.landingReceipt, round: 1 }));
  assert(act(g, q, { op: "ready", round: 1 }));
  assert.equal(q.policy.days, 15);
});

test("city news records exact recipient and a successful relay notifies each beneficiary", (t) => {
  const g = room();
  t.mock.method(Math, "random", () => 0);
  const n = cityEncounter(g);
  assert.deepEqual(n.audience, [0]);
  assert.equal(view(g, 1).headlines[0].key, n.key);
  g.relay = { start: 1, end: 3, visits: [{ id: 1, d: 3 }] };
  progress(
    g,
    g.players[0],
    g.board.find((t) => t.price && !t.big && t.d === 0),
  );
  for (const p of g.players) assert.equal(p.eventNotices.length, 1);
  assert(!view(g, 1).players[0].eventNotices);
});
