import { test } from "node:test";
import assert from "node:assert/strict";
import {
  setupGame,
  act,
  autoFinish,
  bot,
  expire,
  nextDay,
  view,
  upgradeOpen,
} from "../public/game.js";
import {
  service,
  fee,
  feeRange,
  cost,
  land,
  damage,
  improve,
  policyPrices,
  rent,
  neighbors,
  deliver,
} from "../public/city.js";
import { valueOfLot } from "../public/auction.js";
import { cards, give } from "../public/deck.js";
import { pack, resume } from "../public/saves.js";
import { roles } from "../public/roles.js";
const setup = (kind = 1, lv = 2) => {
  const g = setupGame(
    roles.slice(0, 4).map((r) => r.name),
    300,
    [0, 1, 2, 3],
  );
  const [p, q] = g.players;
  for (const a of g.players.slice(1)) a.auto = true;
  g.boxes = [];
  const lot = g.board.find((t) => t.big);
  Object.assign(lot, { owner: 0, lv, kind });
  const ins = g.board.find((t) => t.office === "insurance");
  const home = g.board.find((t) => t.price && !t.big && !t.office);
  const send = (a, op, n, k) => act(g, a, { op, n, k, round: g.round }, 100);
  const approach = (a, t) => {
    Object.assign(a, {
      pos: neighbors[t.parcel][0],
      direction: t.parcel,
      from: null,
    });
    assert(send(a, "roll", 1));
    assert.equal(a.pos, t.parcel);
  };
  return { g, p, q, lot, home, ins, approach, send };
};
const reload = (g) => resume(pack(g, { seen: [] }, 100), 100).g;
test("both five-tier item tables normalize at every face, preserve the exact mean and debit once", (ctx) => {
  let face;
  ctx.mock.method(Math, "random", () => face);
  for (let lv = 1; lv <= 5; lv++)
    for (const kind of [1, 3]) {
      const sums = [0, 0, 0, 0, 0];
      for (let d = 1; d <= 6; d++) {
        face = 0.5;
        const { g, p, q, lot, approach } = setup(kind, lv);
        const s = service(kind, lv, d);
        const first = kind === 1 ? s.common : s.fail,
          second = kind === 1 ? s.rare : s.labRare;
        const values = [first, second, 100 - first - second, s.cost, s.price];
        values.forEach((v, i) => {
          assert(v >= 0);
          sums[i] += v;
        });
        assert.equal(s.cost, d * lv * 40);
        lot.servicePct = 115;
        give(q, cards.consumption_coupon);
        const before = p.bank,
          cash = q.cash;
        face = (d - 0.5) / 6;
        approach(q, lot);
        const paid = Math.floor(Math.round((s.price * 115) / 100) / 2);
        assert.equal(p.bank, before + paid - s.cost);
        assert.equal(q.cash, cash - paid);
        assert.equal(q.serviceNotice.die, d);
        assert.equal(q.serviceNotice.paid, paid);
        assert.equal(q.dice[0], 1);
        expire(g, 101);
        assert.equal(g.payments.length, 1);
        assert.equal(view(g, q.id).payments[0].ledger, undefined);
        assert.match(view(g, p.id).payments[0].ledger, /经营成本/);
        assert.equal(view(g, 0).players[1].serviceNotice, undefined);
      }
      const base = service(kind, lv);
      assert.deepEqual(
        sums.map((n) => n / 6),
        kind === 1
          ? [82 - 2 * lv, 17 + lv, lv + 1, 140 * lv, base.price]
          : [40, 56 - lv, lv + 4, 140 * lv, base.price],
      );
    }
});
test("own commercial receipt precedes upgrade, decline, opening, timeout and bot decisions", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  for (const decision of [
    "build",
    "decline",
    "open",
    "short",
    "max",
    "timeout",
    "bot",
    "grace",
  ]) {
    const { g, p, lot, send, approach } = setup(
      5,
      decision === "open" ? 0 : decision === "max" ? 5 : 2,
    );
    if (!lot.lv) lot.kind = -1;
    if (decision === "short") p.cash = 0;
    if (decision === "bot") {
      Object.assign(p, {
        pos: neighbors[lot.parcel][0],
        direction: lot.parcel,
        from: null,
        planned: { id: "remote_dice", n: 1 },
      });
      bot(g, p, 100);
      assert(p.ready);
      p.auto = false;
    } else approach(p, lot);
    if (decision === "open") {
      assert(!send(p, "ready"));
      assert(send(p, "build", 0, 5));
      assert(!p.serviceNotice);
      assert.equal(p.bonus, 0);
      continue;
    }
    const level = decision === "max" ? 5 : 2;
    assert.equal(p.serviceNotice.level, level, decision);
    if (decision !== "bot") {
      const key = p.landingReceipt;
      assert(key);
      assert(!send(p, "ready"));
      assert(!send(p, "build"));
      assert(!send(p, "readLanding", "stale"));
      const saved = reload(g);
      assert.equal(saved.players[0].landingReceipt, key);
      assert(!upgradeOpen(saved, saved.players[0]));
      if (decision === "grace") autoFinish(g, p, 150, true);
      if (decision === "timeout") {
        autoFinish(g, p, 200);
        assert(!p.landingReceipt);
      } else {
        assert(send(p, "readLanding", key));
        assert(!send(p, "readLanding", key));
        if (decision === "decline") assert(send(p, "decline", 0, p.pos));
        assert.equal(send(p, "build"), !["max", "short"].includes(decision));
      }
    }
    expire(g, 5000);
    assert.equal(p.bonus, level === 5 ? 4 : 2);
    assert.equal(reload(g).players[0].bonus, p.bonus);
  }
});
test("insurance waits for each buyer, owner or tenant and never requires a second action", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  for (const path of [
    "buy",
    "decline",
    "build",
    "pass",
    "rent",
    "free",
    "short",
    "timeout",
  ]) {
    const { g, p, q, ins, send, approach } = setup();
    if (["build", "pass"].includes(path)) ins.owner = p.id;
    if (["rent", "free", "timeout"].includes(path)) {
      ins.owner = q.id;
      give(p, cards.free_pass);
    }
    if (path === "short") p.cash = 0;
    const start = p.cash;
    approach(p, ins);
    if (!["short", "pass", "build"].includes(path)) {
      assert(!send(p, "insure"));
      assert(!send(p, "ready"));
      assert(!p.policy);
      assert(!reload(g).players[0].policy);
      if (path === "timeout") expire(g, 9000);
      else if (["rent", "free"].includes(path))
        assert(send(p, "rent", Number(path === "free")));
      else if (path === "pass" || path === "decline")
        assert(send(p, "decline", 0, p.pos));
      else assert(send(p, path));
    }
    assert(!send(p, "ready"));
    assert(!send(p, "build"));
    assert(send(p, "readLanding", p.landingReceipt));
    if (path === "build") assert(send(p, "build"));
    if (path === "pass") assert(send(p, "decline", 0, p.pos));
    assert.equal(p.policy.premium, 600);
    assert.equal(
      p.cash,
      start - 600 - (p.deal?.amount ?? p.rentSlip?.amount ?? 0),
    );
    assert.equal(p.roll, 1);
    assert(!send(p, "insure"));
    if (path === "buy") {
      approach(q, ins);
      assert(!q.policy);
      assert(send(q, "buy"));
      assert(q.policy);
      assert.equal(g.auctions[ins.parcel].members.length, 2);
    }
    assert(send(p, "ready"));
    assert.equal(reload(g).players[0].cash, p.cash);
    assert.equal(g.insurance.premiums, path === "buy" ? 1200 : 600);
  }
});
test("hotel faces, coupons and consecutive indoor days survive reloading", (ctx) => {
  let d = 1;
  ctx.mock.method(Math, "random", () => (d - 0.5) / 6);
  for (; d <= 6; d++) {
    const { g, p, q, lot, approach } = setup(0, 3);
    give(q, cards.consumption_coupon);
    const cash = q.cash,
      bank = p.bank;
    approach(q, lot);
    const nights = Math.floor((d - 1) / 2);
    assert.equal(cash - q.cash, (100 + 150 * d) / 2);
    assert.equal(p.bank - bank, cash - q.cash);
    const saved = reload(g),
      guest = saved.players[1];
    assert.equal(guest.serviceNotice.die, d);
    assert.equal(guest.serviceNotice.hotelScene, q.serviceNotice.hotelScene);
    if (!nights) assert(!guest.stay);
    guest.roll = 0;
    for (let i = 1; i <= nights; i++) {
      nextDay(saved);
      assert.equal(guest.hotelDay, saved.round);
      assert(!act(saved, guest, { op: "roll", round: saved.round }));
    }
    nextDay(saved);
    assert(!guest.stay);
    assert.equal(guest.pos, lot.parcel);
    assert.equal(saved.payments.length, 1);
  }
});
test("renovation follows the house, keeps the stronger finish, expires after day 60 and only raises rent", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, p, q, lot, home, approach } = setup(2, 3);
  Object.assign(home, { owner: 1, lv: 1 });
  const value = valueOfLot(home),
    build = cost(home),
    original = fee(home),
    bank = p.bank;
  approach(q, lot);
  assert.equal(q.serviceNotice.paid, 1400);
  assert.equal(p.bank - bank, 1040);
  assert.equal(fee(home), Math.round(original * 2.2));
  assert.equal(valueOfLot(home), value);
  assert.equal(cost(home), build);
  assert.equal(home.renovation.until, 60);
  g.round = 12;
  lot.lv = 1;
  land(g, q);
  assert.deepEqual(home.renovation, { level: 3, die: 4, until: 71 });
  improve(g, home);
  improve(g, home);
  const raw = () => fee({ ...home, renovation: null });
  assert.equal(fee(home), Math.round(raw() * 1.4));
  const same = g.board.find((t) => t.street === home.street && t !== home);
  same.owner = q.id;
  assert.equal(rent(same, g), fee(same) + Math.round(fee(home) / 2));
  home.owner = 0;
  home.lv = 5;
  assert.equal(fee(home), Math.round(raw() * 1.24));
  g.round = 71;
  policyPrices(g);
  assert(home.renovation);
  nextDay(g);
  assert(!home.renovation);
  home.lv = 1;
  home.renovation = { level: 1, die: 4, until: 100 };
  damage(g, home);
  assert(!home.renovation);
});
test("ineligible jobs preserve vouchers and historic large projects migrate exactly once", (ctx) => {
  let face = 0.1;
  ctx.mock.method(Math, "random", () => face);
  const { g, p, q, lot, home, approach } = setup(2, 5);
  give(q, cards.consumption_coupon);
  const bank = p.bank;
  approach(q, lot);
  assert.equal(q.serviceNotice.die, 0);
  home.owner = 1;
  land(g, q);
  assert.equal(q.serviceNotice.die, 1);
  face = 0.9;
  home.lv = 5;
  land(g, q);
  assert.equal(q.serviceNotice.die, 6);
  assert.equal(p.bank, bank);
  assert.equal(q.cards[cards.consumption_coupon], 1);
  assert.equal(feeRange(lot), "700～3200");
  q.project = lot.parcel;
  const saved = reload(reload(g)),
    buyer = saved.players[1];
  assert.deepEqual(buyer.jobs, [1]);
  assert.equal(buyer.project, undefined);
  const target = saved.board[home.parcel];
  target.lv = 0;
  deliver(saved, buyer);
  deliver(saved, buyer);
  assert.equal(target.lv, 1);
  assert.equal(buyer.cash, q.cash);
});
test("car preference changes during a stop or after ready affect only a future roll", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { g, p, send } = setup();
  Object.assign(p, {
    vehicle: { id: "car", skin: 1 },
    pos: 0,
    direction: 4,
    from: null,
  });
  assert(send(p, "roll"));
  assert.equal(p.roll, 8);
  assert.equal(p.remaining, 6);
  assert(send(p, "drive", 0));
  assert.deepEqual(p.dice, [4, 4]);
  assert.equal(p.remaining, 6);
  assert.equal(reload(g).players[0].drive, false);
  assert(send(p, "resume", p.pos));
  if (p.landingReceipt) assert(send(p, "readLanding", p.landingReceipt));
  if (!p.managed) send(p, "decline", 0, p.pos);
  assert(send(p, "ready"));
  assert(send(p, "drive", 1));
  assert.equal(p.roll, 8);
  assert(!send(p, "drive", 2));
});
test("only the bidder sees their own subsidy and insurance cannot invalidate a prepaid bid", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.5);
  const { p, q, g, ins, approach, send } = setup();
  give(p, cards.buy_coupon);
  p.cash = ins.price;
  for (const a of [p, q]) {
    approach(a, ins);
    assert(send(a, "buy", Number(a === p)));
  }
  assert(p.cash < 0);
  assert.deepEqual(view(g, p.id).auctions[ins.parcel].subsidies, [p.id]);
  assert.deepEqual(view(g, q.id).auctions[ins.parcel].subsidies, []);
  expire(g, 16000);
  assert(act(g, p, { op: "bid", n: ins.price, round: 1 }, 16001));
  assert(!act(g, p, { op: "bid", n: ins.price, round: 1 }, 16002));
});

test("close an exchange before upgrading the house, including after reload", () => {
  for (const office of ["market", "stock"]) {
    const { g, p, send, approach } = setup();
    const t = g.board.find((t) => t.office === office);
    t.owner = p.id;
    approach(p, t);
    assert(!send(p, "ready"));
    assert(!send(p, "build"));
    assert(!send(p, "leaveExchange", p.pos + 1, office));
    assert(send(p, "leaveExchange", p.pos, office));
    const saved = reload(g);
    assert(upgradeOpen(saved, saved.players[0]));
    assert(!send(p, "leaveExchange", p.pos, office));
    assert(send(p, "build"));
    assert(send(p, "ready"));
  }
});

test("food court dish persists through restore and upgrade, coupon halves only the guest bill", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.58);
  const { g, p, q, lot, approach, send } = setup(5, 2);
  give(q, cards.consumption_coupon);
  approach(q, lot);
  assert.equal(q.serviceNotice.paid, 375);
  approach(p, lot);
  assert.equal(p.serviceNotice.dish, "清蒸鲈鱼");
  const saved = reload(g).players[0];
  assert.equal(saved.serviceNotice.dish, p.serviceNotice.dish);
  assert.equal(saved.landingReceipt, p.serviceNotice.key);
  assert(send(p, "readLanding", p.landingReceipt));
  assert(send(p, "build"));
  assert.equal(lot.lv, 3);
  assert.equal(p.serviceNotice.dish, "清蒸鲈鱼");
  assert.equal(p.bonus, 2);
});
