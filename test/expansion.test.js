import { fixedFunds as game } from "../fixtures/funds.js";
import {
  stockQuote,
  factoryQuote,
  factoryTrade,
  enterMarket,
} from "../public/economy.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  act,
  expire,
  settle,
  extend,
  purchaseOpen,
  worth,
  autoFinish,
  capacity,
} from "../public/game.js";
import { tiles, roads, neighbors, parcel, walk, fee } from "../public/city.js";
import { rules, hurt, refill } from "../public/visits.js";

function make(limit) {
  const g = game(["甲", "乙"], limit);
  g.boxes = [];
  return g;
}
function send(g, i, op, n, k) {
  return act(
    g,
    g.players[i],
    { op, n, k, round: g.round, ...factoryQuote(g.players[i], g.firms[k]) },
    100,
  );
}
function approach(g, office, steps = 1) {
  const p = g.players[0];
  const pos = tiles.findIndex((t) => t.office === office);
  const pre = neighbors[pos][0];
  Object.assign(p, { pos: pre, from: null, direction: pos, cards: [1, 0, 0] });
  assert(send(g, 0, "roll", steps));
  return pos;
}

test("leisure road is reversible, with alternating rests and a single two-frontage plot", () => {
  const path = roads[6].path;
  assert.equal(tiles.filter((t) => t.price && !t.big).length, 80);
  assert.equal(tiles.filter((t) => t.big).length, 9);
  assert(!tiles.some((t) => t.base === "card"));
  for (const { plot } of tiles.filter((t) => t.plot)) {
    for (const { curve } of roads)
      for (const point of curve) {
        const dx = Math.max(0, Math.abs(plot.x - point.x) - plot.w / 2);
        const dy = Math.max(0, Math.abs(plot.y - point.y) - plot.h / 2);
        assert(Math.hypot(dx, dy) > 0.495);
      }
  }
  for (const route of [path, [...path].reverse()]) {
    const p = { pos: route[0], direction: route[1], from: null };
    assert.deepEqual(walk(p, 15), route.slice(1));
  }
  for (const start of [1, 9])
    assert.deepEqual(
      path.slice(start, start + 6).map((i) => tiles[i].base),
      [
        "blank",
        "park",
        start === 9 ? "shop" : "blank",
        "fate",
        "blank",
        "park",
      ],
    );
  assert.equal(parcel(path[7]), parcel(path[8]));
  assert(tiles[parcel(path[8])].big);
  for (const r of roads)
    for (const [j, i] of r.path.entries()) {
      const t = tiles[i];
      if (!t.big) continue;
      const v = tiles[r.path[j + 1]];
      assert.equal(v.parcel, i);
      assert.equal(v.y, t.y);
      assert(Math.abs((v.x + t.x) / 2 - t.plot.x) < 0.001);
    }
});
test("gift boxes refill every other day and only one visitor claims the shared landing", () => {
  const g = game(["甲", "乙"]);
  assert.equal(new Set(g.boxes).size, 4);
  assert(!g.boxes.includes(0));
  const target = roads[0].path[1];
  g.boxes = [target];
  for (const i of [0, 1]) {
    send(g, i, "direction", target);
    send(g, i, "roll", 1);
    assert(purchaseOpen(g, g.players[i]));
    assert.equal(
      g.players[i].cards.reduce((s, v) => s + v),
      1 - i,
    );
  }
  assert.equal(g.boxes.length, 0);
  settle(g);
  refill(g);
  assert.equal(g.boxes.length, 0);
  settle(g);
  assert.equal(g.boxes.length, 4);
  assert(!g.boxes.some((i) => g.players.some((p) => p.pos === i)));
});
test("all ready closes registration early, retains 20s for bids and ends immediately on final offer", () => {
  for (const competitors of [1, 2]) {
    const g = make(),
      i = roads[0].path[1];
    for (const p of g.players) {
      send(g, p.id, "direction", i);
      send(g, p.id, "roll", 1);
      if (p.id < competitors) assert(send(g, p.id, "buy"));
    }
    send(g, 0, "ready");
    expire(g, 200);
    assert.equal(g.auctions[i].phase, "join");
    if (competitors === 1) assert(send(g, 1, "decline", 0, g.players[1].pos));
    send(g, 1, "ready");
    expire(g, 300);
    if (competitors === 2) {
      assert.equal(g.auctions[i].phase, "prepare");
      assert.equal(g.auctions[i].end, 5300);
      assert(!act(g, g.players[0], { op: "bid", round: 1, n: 2000 }, 5299));
      expire(g, 5300);
      assert.equal(g.auctions[i].end, 25300);
      const bid = (id) =>
        act(
          g,
          g.players[id],
          { op: "bid", round: 1, n: 2000 - id * 100 },
          5500,
        );
      assert(bid(0));
      expire(g, 5700);
      assert.equal(g.auctions[i].phase, "bid");
      assert(bid(1));
      expire(g, 5800);
    }
    assert.equal(g.board[i].owner, 0);
    assert(!g.auctions[i]);
  }
});
test("exchange pauses only the visitor, cannot bill residential rent until landing", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const g = make(),
    p = g.players[0],
    path = roads[4].path;
  g.board[path[2]].owner = 1;
  g.boxes = [path[2]];
  assert(!send(g, 0, "transfer", 500));
  send(g, 0, "direction", path[1]);
  send(g, 0, "roll", 4);
  assert.equal(p.remaining, 2);
  assert.equal(p.cash, 15000);
  assert.equal(p.travel, undefined);
  assert(!purchaseOpen(g, p));
  assert(!send(g, 0, "ready"));
  assert(!send(g, 0, "buy"));
  assert(!send(g, 0, "order", 1, "s0"));
  assert(send(g, 0, "factoryTrade", 2, 0));

  assert.equal(p.bank, 8160);
  assert(send(g, 1, "roll", 1));
  assert(send(g, 0, "resume", path[2]));
  assert(!send(g, 0, "resume", path[2]));
  assert.equal(p.travel, undefined);
  assert.equal(p.pos, path[4]);
  assert.equal(g.boxes.length, 1);
  assert(!send(g, 0, "order", 0, 0));
  assert(purchaseOpen(g, p));
  settle(g);
  assert.equal(p.bank, 8160);
  assert.equal(capacity(g.firms[0]), 98);
});
test("bank on a residential square: transfers while passing, loan only when stopped and debt counted once", () => {
  const g = make(),
    p = g.players[0];
  approach(g, "bank", 2);
  assert(p.remaining);
  assert(send(g, 0, "transfer", -1000));
  assert(!send(g, 0, "loan"));
  autoFinish(g, p);
  assert.equal(p.remaining, 0);
  assert.equal(p.visit, null);
  assert.equal(p.cash, 16000 + (tiles[p.pos].base === "park" ? 450 : 0));
  const h = make(),
    q = h.players[0];
  approach(h, "bank");
  assert(!send(h, 0, "loan"));
  assert(send(h, 0, "decline", 0, q.pos));
  assert(
    act(h, q, {
      op: "loan",
      n: 3000,
      k: q.bankSerial,
      term: 7,
      round: 1,
      revision: q.bankRevision,
    }),
  );
  assert(!send(h, 0, "loan"));
  assert.equal(worth(h, q), 27000 - 60);
  h.round = q.loan.due;
  // Isolate the loan debit from unrelated random city transfers on this day.
  h.checked = h.round;
  const cash = q.cash;
  settle(h);
  assert.equal(q.cash, cash - 3060);
  assert.equal(q.loan, null);
});

test("two banks and insurer share residential stops, junctions stay clear", () => {
  const banks = tiles.filter((t) => t.office === "bank");
  assert.equal(banks.length, 2);
  assert(
    [...banks, tiles.find((t) => t.office === "insurance")].every(
      (t) => t.price && !t.big && t.plot,
    ),
  );
  assert(tiles.slice(0, 4).every((t) => !t.office));
});
test("immediate stock fees at home, passing and landing; private quotes reject replay", () => {
  for (const steps of [0, 1, 2]) {
    const g = make(),
      [p] = g.players;
    if (steps) approach(g, "stock", steps);
    if (steps === 1 && purchaseOpen(g, p))
      assert(send(g, 0, "decline", 0, p.pos));
    const before = p.bank;
    const fee = steps ? 10 : 60;
    const quote = () => ({
      round: g.round,
      op: "stockTrade",
      k: "s1",
      n: 2,
      ...stockQuote(g, p, g.stocks[1]),
    });
    const a = quote();
    assert(!act(g, p, { ...a, rate: 0 }));
    assert(!act(g, p, { ...a, price: 42 }));
    assert(!act(g, p, { ...a, k: 0 }));
    assert(!act(g, p, { ...a, n: 0 }));
    assert(act(g, p, a));
    assert(!act(g, p, a));
    assert.equal(p.bank, before - 2000 - fee);
    assert.equal(p.basis.s1, 2000 + fee);
    assert.equal(worth(g, p), 27000 - fee);
    assert.equal(p.fills[0].fee, fee);
    assert.equal(p.hold.s1, 2);
    assert(act(g, p, { ...quote(), n: -1 }));
    assert.equal(p.basis.s1, 1000 + fee / 2);
    assert.equal(p.bank, before - 1000 - fee * 1.5);
    assert(!act(g, p, { ...quote(), n: -2 }));
    const bank = p.bank;
    // Isolate the already booked trade. A timeout roll to a fate square can
    // independently debit 3% of the investment or trigger another award.
    // settle opens the next day. A cash-to-bank story on that day would
    // obscure the balance check even with a deterministic destination.
    g.checked = g.round + 1;
    for (const a of g.players) {
      if (!a.roll) {
        a.direction = 4;
        assert(send(g, a.id, "roll", 1));
      }
    }
    if (p.remaining) assert(send(g, 0, "resume", p.pos));
    settle(g);
    assert.equal(p.bank, bank);
    assert.equal(p.hold.s1, 1);
    assert(!act(g, p, a));
  }
});
test("last stock lot, fee-inclusive funds, stale location and sale reopen availability", () => {
  const g = make(),
    [p, q] = g.players;
  g.stocks[0].price = 1001;
  q.hold.s0 = 19;
  const buy = (r) => ({
    op: "stockTrade",
    k: "s0",
    round: 1,
    n: 1,
    ...stockQuote(g, r, g.stocks[0]),
  });
  const rival = buy(q);
  p.bank = 1031;
  assert(!act(g, p, buy(p)));
  p.bank++;
  const remote = buy(p);
  p.pos = tiles.findIndex((t) => t.office === "stock");
  assert(!act(g, p, remote));
  p.pos = 0;
  assert(act(g, p, remote));
  assert.equal(p.bank, 0);
  assert(!act(g, q, rival));
  assert(act(g, p, { ...buy(p), n: -1 }));
  assert.equal(p.bank, 970);
  assert(act(g, q, rival));
  assert.equal(q.hold.s0, 20);
  p.ready = true;
  assert(!act(g, p, buy(p)));
});
test("insurance only on landing, with rent, renewal, event and tool payouts, no duplicate claim", () => {
  const g = make(),
    p = g.players[0];
  g.round = 299;
  const i = tiles.findIndex((t) => t.office === "insurance");
  g.board[i].owner = 1;
  approach(g, "insurance");
  assert.equal(p.cash, 15000 - fee(g.board[i]) - p.policy.premium);
  assert(!send(g, 0, "insure"));
  const end = p.cover;
  assert.equal(end, 298 + p.policy.die * 5);
  assert(!send(g, 0, "insure"));
  assert.equal(g.insurance.premiums, p.policy.die * 5 * rules.premium);
  settle(g);
  approach(g, "insurance");
  send(g, 0, "ready");
  assert.equal(p.cover, end + p.policy.die * 5);
  settle(g);
  assert(extend(g, 300));
  const cash = p.cash,
    bank = p.bank,
    prior = g.insurance.claims;
  g.round = p.cover;
  hurt(g, p, "bomb", 1);
  hurt(g, p, "bomb", 1);
  hurt(g, p, "fall", 2);
  assert.equal(p.cash, cash - 900);
  assert.equal(p.bank, bank + 900);
  assert.equal(g.insurance.claims - prior, 900);
  g.round++;
  hurt(g, p, "crash", 3);
  assert.equal(p.cash, cash - 1700);
  const h = make();
  approach(h, "insurance", 2);
  assert.equal(h.insurance.premiums, 0);
});
test("same economy snapshot produces identical capacity with or without trading", (t) => {
  t.mock.method(Math, "random", () => 0.5);
  const g = make(),
    h = structuredClone(g);
  for (let day = 1; day <= 18; day++) {
    for (const state of [g, h]) {
      approach(state, "market");
      if (state === g) send(state, 0, "factoryTrade", day % 2 ? 4 : -4, 0);
      settle(state);
    }
    assert.deepEqual(g.firms.map(capacity), h.firms.map(capacity));
  }
  assert(g.firms[0].scale > 98);
});
test("unlimited and repeated extension keep dates, assets and pending effects", (t) => {
  // Keep the calendar test independent of unscheduled auctions and story letters.
  t.mock.method(Math, "random", () => 0.5);
  const g = make(),
    p = g.players[0];
  assert.equal(g.limit, 300);
  g.round = 300;
  p.cover = 328;
  p.bonus = 2;
  for (const day of [300, 350, 400]) {
    while (!g.over && g.round <= day) settle(g);
    assert(g.over);
    assert.equal(g.round, day);
    const before = structuredClone(p);
    assert(extend(g, day));
    assert.equal(g.limit, day + 50);
    assert(!extend(g, day));
    assert.equal(g.round, day + 1);
    assert.deepEqual(p, before);
  }
  const h = make(0);
  for (let i = 0; i < 401; i++) settle(h);
  assert.equal(h.round, 402);
  assert(!h.over);
  h.endRequested = true;
  settle(h);
  assert(h.final && h.over);
  assert(!extend(h, h.round));
});
