import test from "node:test";
import assert from "node:assert/strict";
import { setupGame, publishWeek, supportWinner } from "../public/game.js";
import { land, cityFor, exits, walk } from "../public/city.js";
import { study, insure, examChance } from "../public/visits.js";
import { cards } from "../public/deck.js";
import { roles } from "../public/roles.js";
import { useGear } from "../public/gear.js";
import { checkout } from "../public/stays.js";
import { pack, resume } from "../public/saves.js";
import { landingGroups, stationOffset } from "../public/staging.js";
import { liveSubject } from "../public/television.js";

function game(n = 2, map = "bay") {
  const g = setupGame(
    roles.slice(0, n).map((r) => r.name),
    300,
    [],
    map,
  );
  for (const a of g.players.slice(1)) a.auto = true;
  return g;
}
const load = (g) => resume(pack(g, { seen: [] })).g;

test("each insurance face adds five days and 150 once, including renewals", (ctx) => {
  const g = game(),
    p = g.players[0],
    start = p.cash;
  let d = 1;
  ctx.mock.method(Math, "random", () => (d - 0.5) / 6);
  for (; d <= 6; d++) {
    const end = p.cover;
    p.visit = "insurance";
    assert(insure(g, p));
    assert(!insure(g, p));
    assert.equal(p.cover, end + d * 5);
    assert.equal(p.policy.premium, 150 * d);
  }
  assert.equal(g.insurance.premiums, 3150);
  assert.equal(start - p.cash, 3150);
});
test("five training levels × six faces, visitor/owner, no examination, no double payment on reload", (ctx) => {
  const g = game(),
    [p, q] = g.players,
    t = g.board.find((t) => t.big);
  p.pos = t.parcel;
  p.managed = true;
  p.cash = 200000;
  let d;
  ctx.mock.method(Math, "random", () => (d - 0.5) / 6);
  let total = 0;
  for (const owner of [0, 1])
    for (let lv = 1; lv <= 5; lv++)
      for (d = 1; d <= 6; d++) {
        Object.assign(t, { owner, kind: 6, lv });
        const { cash } = p,
          { bank } = q;
        land(g, p);
        total += d * (5 + lv);
        assert.equal(p.study, total / 5);
        assert(!p.exam);
        assert.equal(p.serviceNotice.die, d);
        assert.equal(cash - p.cash, owner ? 200 + 80 * lv * d : 0);
        assert.equal(q.bank - bank, cash - p.cash);
      }
  const r = load(g).players[0];
  assert.equal(r.study, total / 5);
  assert.equal(r.cash, p.cash);
  p.degree = 6;
  const start = p.cash;
  land(g, p);
  study(g, p);
  assert(!p.exam.die);
  assert(!p.serviceNotice.die);
  assert.equal(p.study, total / 5);
  assert.equal(p.cash, start);
});
test("school retains fractional training points on failure and clears on success", (ctx) => {
  for (let i = 0; i < 6; i++) {
    assert.equal(examChance(i, 4), 5 * (10 - i));
    assert.equal(examChance(i, 22), 100);
  }
  const g = game(),
    p = g.players[0],
    t = g.board.find((t) => t.big);
  Object.assign(t, { owner: 1, kind: 6, lv: 2 });
  p.pos = t.parcel;
  p.degree = 1;
  const rolls = [0, 0, 0.3065, 0, 0.395];
  ctx.mock.method(Math, "random", () => rolls.shift());
  land(g, p);
  assert.equal(p.study, 1.4);
  study(g, p);
  assert.equal(p.exam.chance, 30.6);
  assert.equal(p.study, 2.4);
  assert.equal(p.degree, 1);
  study(g, p);
  assert.equal(p.exam.chance, 39.6);
  assert.equal(p.degree, 2);
  assert.equal(p.study, 0);
  assert.deepEqual(load(g).players[0].exam, p.exam);
});
test("hotel keeps each gate and onward direction for both stays and early checkout after reload", (ctx) => {
  let d = 3;
  ctx.mock.method(Math, "random", () => (d - 0.5) / 6);
  for (const map of ["bay", "maple"])
    for (const duration of [1, 2, "early"])
      for (const side of [0, 1]) {
        const g = game(2, map),
          p = g.players[0],
          t = g.board.find((t) => t.big),
          { tiles, neighbors } = cityFor(g);
        const gates = tiles.flatMap((x, i) =>
            x.parcel === t.parcel ? [i] : [],
          ),
          gate = gates[side];
        Object.assign(t, { owner: 1, kind: 0, lv: 1 });
        Object.assign(p, {
          pos: gate,
          from: neighbors[gate].find((i) => !gates.includes(i)),
        });
        d = duration === 1 ? 3 : 5;
        land(g, p);
        assert.equal(p.stay.until, d === 3 ? 3 : 4);
        const saved = load(g),
          r = saved.players[0];
        saved.round = 2;
        checkout(saved, r);
        assert(r.stay);
        if (duration === "early") useGear(saved, r, "checkout");
        else {
          saved.round = r.stay.until;
          checkout(saved, r);
        }
        assert.equal(r.pos, gate);
        assert.equal(r.from, p.from);
        assert(!r.stay);
        assert.deepEqual(exits(r), [gates[1 - side]]);
        assert.deepEqual(walk(r, 1), [gates[1 - side]]);
        assert.equal(r.cash, p.cash);
        assert.equal(r.hotelExit, undefined);
      }
});
test("moving, paused and pending pawns stay full-size through crossings, TV follows fixed seats", () => {
  const players = Array.from({ length: 8 }, (_, id) => ({ id, pos: 4 })),
    points = players.map(() => ({ x: 1, y: 1 }));
  const anim = [{ route: [2, 4], end: 100 }];
  players[1].remaining = 1;
  points[2].moving = points[3].moving = true;
  const groups = () => [...landingGroups(players, points, anim, 50).values()];
  assert.deepEqual(groups(), [[0], [1], [2], [3], [4, 5, 6, 7]]);
  assert.equal(liveSubject(players, 0, points, 4).id, 2);
  assert.equal(liveSubject(players, 0, points, 2, 4).id, 4);
  assert.equal(liveSubject(players.slice(0, 4), 0, points, 2, 4).id, 2);
  assert.equal(liveSubject(players.slice(0, 1), 0, points, 2, 4), undefined);
  anim[0].end = 50;
  players[1].remaining = 0;
  points[2].moving = points[3].moving = false;
  assert.equal(groups()[0].length, 8);
  assert.equal(
    new Set(players.map((p) => stationOffset(8, p.id).join())).size,
    8,
  );
  players[3].pos = 5;
  assert.equal(groups()[0].length, 7);
});
test("two pools of 36000, week 12 to 13, grant and coupon rounding for each seat count", (ctx) => {
  let value = 0;
  ctx.mock.method(Math, "random", () => value);
  for (let n = 1; n <= 8; n++)
    for (value of [0, 0.999]) {
      const g = game(n);
      for (const [key, base] of [
        ["cash", 15000],
        ["bank", 12000],
      ]) {
        const amounts = g.players.map((p) => p[key] - base);
        assert.equal(
          amounts.reduce((x, y) => x + y),
          36000,
        );
        assert(Math.max(...amounts) - Math.min(...amounts) <= 1);
      }
      const openings = g.players.map((p) => p.opening);
      assert(Math.max(...openings) - Math.min(...openings) <= 1);
      g.round = 84;
      publishWeek(g, []);
      assert(!g.closing.support);
      assert(g.players.every((p) => p.weeklyIncome.subsidy === 1000));
      g.players.forEach((p) => {
        p.cash = -2000 * p.id;
        p.bank = 0;
      });
      g.round = 91;
      publishWeek(g, []);
      const s = g.closing.support;
      if (n === 1) {
        assert(!s);
        continue;
      }
      assert.equal(s.cash, 100 * n);
      assert.equal(s.count, value ? Math.floor(n / 4) : Math.ceil(n / 4));
      assert.equal(s.receiver, value ? n - 1 : Math.ceil(n / 2));
      assert.equal(g.players[s.receiver].cash, -2000 * s.receiver + 100 * n);
      if (s.count) {
        assert.equal(s.tenant, s.receiver);
        assert.equal(g.players[s.tenant].cards[cards.half_rent], s.count);
      }
      const before = JSON.stringify(g);
      publishWeek(g, []);
      assert.equal(JSON.stringify(g), before);
    }
});
test("ties are shuffled and rank weights are 1:2:3:4", (ctx) => {
  const players = game(8).players;
  let r = 0;
  ctx.mock.method(Math, "random", () => r);
  const pick = (fn) => supportWinner(players, fn).id;
  const one = pick(() => 1);
  r = 0.99;
  assert.notEqual(
    pick(() => 1),
    one,
  );
  const tickets = Array.from({ length: 10 }, (_, i) => {
    r = (i + 0.5) / 10;
    return pick((p) => -p.id);
  });
  assert.deepEqual(tickets, [4, 5, 5, 6, 6, 6, 7, 7, 7, 7]);
});
