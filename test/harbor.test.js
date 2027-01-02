import test from "node:test";
import assert from "node:assert/strict";
import {
  setupGame as game,
  act,
  view,
  expire,
  autoFinish,
  settle,
  bankPending,
  worth,
} from "../public/game.js";
import { tiles, neighbors, contributors, resolveRent } from "../public/city.js";
import { cards, give, plannable } from "../public/deck.js";
import { enqueue, beginSale, eligible } from "../public/auction.js";
import { openBox } from "../public/encounters.js";
import { study } from "../public/visits.js";

function setup(site = 5) {
  const g = game(["甲", "乙"]);
  g.boxes = [];
  g.drops = {};
  const [p, q] = g.players;
  for (const a of [p, q])
    Object.assign(a, { pos: neighbors[site][0], direction: site });
  const send = (op, n, k, a = p) =>
    act(
      g,
      a,
      {
        op,
        n,
        k,
        round: g.round,
        ...(op === "loan"
          ? { k: a.bankSerial, n: 3000, term: 7, revision: a.bankRevision }
          : {}),
      },
      1000,
    );
  return { g, p, q, t: g.board[site], send };
}

test("starting pools are distributed once across all seats, including bots", () => {
  for (let n = 1; n <= 6; n++) {
    const g = game(Array.from({ length: n }, (_, i) => "甲" + i));
    for (const p of g.players) {
      assert.equal(p.cash, 15000 + 36000 / n);
      assert.equal(p.bank, 12000 + 36000 / n);
      assert.equal(worth(g, p), p.opening);
      assert.equal(view(g, p.id).players[p.id].opening, p.opening);
    }
  }
});
for (const site of [5, 50]) {
  test(
    "bank " + site + " handles lots before transfers and remembers departure",
    () => {
      for (const owner of [-1, 0, 1]) {
        const { g, p, t, send } = setup(site);
        t.owner = owner;
        if (owner === 1) give(p, cards.free_pass);
        assert(send("roll", 1));
        if (owner !== 0) {
          assert(bankPending(g, p));
          assert(!send("transfer", -100));
          assert(!send("loan"));
          assert(!send("leaveBank", p.bankSerial));
          if (owner === 1) assert(send("rent", 1));
          else assert(send("decline", 0, site));
        } else assert(!send("build", 0));
        assert(!bankPending(g, p));
        assert(send("transfer", 100));
        if (owner === 0) assert(send("build", 0));
        assert(!send("transfer", -50));
        assert(!send("leaveBank", p.bankSerial + 1));
        assert(!send("leaveBank", p.bankSerial));
        assert.equal(view(g, 0).players[0].visit, null);
        assert(!send("loan"));
        assert(!send("transfer", 200));
      }
    },
  );
  test(
    "bank " +
      site +
      " accepts one purchase each through the sealed round, allows upgrades and transit",
    () => {
      {
        const { g, p, q, t, send } = setup(site);
        for (const a of [p, q]) {
          assert(send("roll", 1, null, a));
          assert(send("buy", 0, null, a));
          assert(!bankPending(g, a));
          assert.equal(a.cash, 33000 - t.price);
          assert(!send("buy", 0, null, a));
        }
        assert(send("leaveBank", q.bankSerial, null, q));
        expire(g, 11001);
        expire(g, 16001);
        assert.equal(p.visit, "bank");
        assert.equal(q.visit, null);
        assert.equal(view(g, 0).auctions[site].phase, "bid");
        assert(send("bid", t.price));
      }
      {
        const { p, t, send } = setup(site);
        t.owner = 0;
        assert(send("roll", 1));
        assert(!send("build", 0));
        assert(send("loan"));
        if (p.visit) assert(send("leaveBank", p.bankSerial));
        assert(send("build", 0));
        assert.equal(t.lv, 1);
        assert.equal(p.bankSerial, 1);
      }
      {
        const { p, send } = setup(site);
        assert(send("roll", 2));
        assert.equal(p.remaining, 1);
        assert(!send("loan"));
        assert(send("transfer", 100));
        assert(!send("resume", site));
        assert.equal(p.remaining, 0);
      }
    },
  );
}
test("landing receipts use frozen shares, discounts, owner deposits and no phantom income", () => {
  for (const id of ["half_rent", "free_pass", null]) {
    const { g, p, q, t, send } = setup(6);
    t.owner = 1;
    t.lv = 5;
    g.board[5].owner = 1;
    give(p, cards.free_pass);
    if (id === "half_rent") give(p, cards.half_rent);
    p.cash = 1;
    assert(send("roll", 1));
    const parts = contributors(t, g),
      gross = p.rentDue.amount;
    g.board[5].lv = 3;
    assert(send("rent", Number(id === "free_pass")));
    assert(!resolveRent(g, p, false));
    const s = p.rentSlip;
    assert.deepEqual(s.parts, parts);
    assert.equal(s.total, gross);
    assert.equal(s.after, p.cash);
    assert.equal(
      s.amount,
      id === "free_pass"
        ? 0
        : id === "half_rent"
          ? Math.max(0, Math.min(Math.floor(gross / 2), gross - 500))
          : gross,
    );
    assert.equal(s.bankAfter, q.bank);
    assert.equal(q.bank - 30000, s.amount);
    assert.equal(s.large, s.amount > 1);
    assert.equal(g.payments.length, s.amount ? 1 : 0);
    assert(!view(g, 1).players[0].rentSlip);
  }
});
test("pickups identify the winner, preserve the public drop and keep gift contents private", () => {
  const { g, p, q, send } = setup(6);
  give(p, cards.net);
  assert(send("card", cards.net));
  g.boxes = [6, 7];
  g.drops = { 6: { card: "brake" }, 7: { card: null } };
  assert(send("roll", 2));
  assert(!openBox(g, q, 6));
  assert.deepEqual(
    g.pickups.map((x) => [x.who, x.pos, x.step, x.drop.card]),
    [
      [0, 6, 1, "brake"],
      [0, 7, null, null],
    ],
  );
  assert.equal(g.pickups[1].seq, p.reward.seq);
  assert.equal(view(g, 1).players[0].reward, undefined);
  assert.equal(g.pickupSerial, 2);
});
test("plans use one future roll only, cannot be stacked, and mirror waits for the roll", (t) => {
  t.mock.method(Math, "random", () => 0.45);
  for (const id of plannable) {
    const { g, p, send } = setup(6);
    give(p, cards[id]);
    assert(send("roll", 1));
    const pos = p.pos;
    assert(send("decline", 0, p.pos));
    assert(send("reserve", 1, id), id);
    assert.equal(p.pos, pos);
    assert.equal(p.cards[cards[id]], 1);
    assert(!p.choice);
    assert(!send("reserve", 1, id));
    assert(!view(g, 1).players[0].planned);
    assert(send("ready"));
    settle(g, 1001);
    assert.equal(p.planned.id, id);
    assert(!send("roll", 1));
    assert(send("roll"));
    if (id === "mirror") {
      assert(p.choice);
      assert(send("choose", 1, p.choice.end));
    }
    assert(!p.planned);
    assert.equal(p.moveId, id);
    assert.equal(p.cards[cards[id]], 0);
    assert(!send("roll"));
    if (id === "parity_dice") assert.equal(p.dice[0] % 2, 1);
  }
});
test("cancel, turtle, net and vehicle respect separate active and movement slots", () => {
  const { g, p, send } = setup(6);
  for (const id of ["mirror", "net", "ebike", "stay", "teleport", "home"])
    give(p, cards[id]);
  assert(send("roll", 1));
  assert(send("decline", 0, p.pos));
  assert(!send("reserve", 0, "remote_dice"));
  for (const id of ["stay", "teleport", "home"])
    assert(!send("reserve", 0, id));
  assert(send("reserve", 0, "mirror"));
  assert(send("cancelPlan", p.planned.at));
  assert(send("reserve", 0, "mirror"));
  assert(send("card", cards.net));
  assert(send("card", cards.ebike, 0));
  p.slowDay = 2;
  assert(send("ready"));
  settle(g, 1001);
  assert(send("roll"));
  assert.equal(p.roll, 1);
  assert.equal(p.planned.id, "mirror");
  assert(p.net);
  assert.equal(p.cards[cards.net], 1);
  assert(!send("card", cards.ebike, 0));
  assert.equal(p.roll, 1);
  autoFinish(g, p);
  settle(g, 1010);
  autoFinish(g, p, 2000);
  assert(!p.choice);
  assert(!p.planned);
  assert.equal(p.moveId, "mirror");
});
test("school stop, progress and weekly stipend survive aid end without replay", (t) => {
  const { g, p, send } = setup(52);
  t.mock.method(Math, "random", () => 0.99);
  assert(send("roll", 1));
  assert.equal(p.exam.points, 6);
  assert(!p.exam.passed);
  assert.equal(view(g, 0).players[0].study, 6);
  assert(!view(g, 1).players[0].exam);
  study(g, p);
  assert.equal(p.exam.chance, 100);
  assert.equal(p.degree, 1);
  assert.equal(p.study, 0);
  for (const day of [7, 91]) {
    g.round = day;
    g.checked = day;
    p.degree = 3;
    for (const a of g.players) a.roll = 1;
    const before = p.cash;
    settle(g);
    assert.equal(p.weeklyIncome.education, 300);
    assert.equal(p.weeklyIncome.subsidy, day === 7 ? 1000 : 0);
    assert.equal(p.cash - before, day === 7 ? 1300 : 300);
    view(g, 0);
    assert.equal(p.degree, 3);
  }
});
test("municipal listing exposes trigger, eligibility and price to both seats", () => {
  const { g, p, t } = setup(6);
  enqueue(g, "vacant_land_auction", p, [t]);
  beginSale(g, 1234);
  for (const a of g.players) {
    const s = view(g, a.id).sale;
    assert.equal(s.trigger, 0);
    assert.equal(s.site, 6);
    assert.equal(s.base, t.price);
    assert(eligible(s, a.id));
    assert.equal(s.next, 6234);
  }
});
test("planned brake stops at the first junction instead of rerolling today", (t) => {
  t.mock.method(Math, "random", () => 0.55);
  const { g, p, send } = setup(4);
  p.pos = 5;
  p.direction = 4;
  give(p, cards.brake);
  assert(send("roll", 1));
  assert.equal(p.pos, 4);
  assert(!send("reserve", 0, "brake"));
  assert(send("decline", 0, 4));
  assert(send("reserve", 0, "brake"));
  assert.equal(p.pos, 4);
  assert(send("ready"));
  settle(g);
  assert(send("roll"));
  assert(p.roll > 1);
  assert.equal(p.pos, 0);
  assert.equal(p.remaining, 0);
  assert.equal(p.cards[cards.brake], 0);
});
test("bank timeout pays rent before correcting the resulting shortfall", () => {
  const { g, p, q, send } = setup();
  g.board[5].owner = 1;
  p.cash = 0;
  give(p, cards.free_pass);
  assert(send("roll", 1));
  const cost = p.rentDue.amount;
  autoFinish(g, p);
  autoFinish(g, p);
  assert.equal(p.cash, 0);
  assert.equal(p.bank, 30000 - cost);
  assert.equal(q.bank, 30000 + cost);
  assert.equal(g.payments.length, 1);
  assert(p.rentSlip.atBank);
});
