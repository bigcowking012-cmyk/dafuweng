import test from "node:test";
import assert from "node:assert/strict";
import { setupGame as game, view, act, expire } from "../public/game.js";
import { roads, parcel, cost } from "../public/city.js";
import { give, take, cards } from "../public/deck.js";

test("payment emits a single purchase receipt before confirmation, then a new one on building", () => {
  const g = game(["A", "B"]),
    p = g.players[0];
  p.pos = roads[0].path[1];
  p.roll = 1;
  const i = parcel(p.pos),
    site = g.board[i];
  const run = (op) => act(g, p, { op, round: g.round }, 100);
  const cash = p.cash;
  assert(run("buy"));
  assert.equal(site.owner, -1);
  assert.deepEqual(p.deal, {
    day: 1,
    site: i,
    op: "buy",
    amount: cash - p.cash,
    seq: 1,
  });
  assert.deepEqual(view(g, 1).players[0].deal, p.deal);
  assert(!run("buy"));
  expire(g, 30000);
  assert.equal(site.owner, 0);
  assert.equal(p.deal.seq, 1);
  assert(!run("build"));
  g.round++;
  p.managed = false;
  const amount = cost(site);
  assert(run("build"));
  assert.deepEqual(p.deal, { day: 2, site: i, op: "build", amount, seq: 2 });
  assert.equal(site.lv, 1);
  assert(!run("build"));
  assert.equal(p.deal.seq, 2);
});
test("same action can spend and gain the same item, receipts are private and bounded", () => {
  const g = game(["A", "B"]),
    p = g.players[0];
  assert(take(p, "remote_dice"));
  assert(!take(p, "remote_dice"));
  give(p, cards.remote_dice);
  assert.deepEqual(
    p.cardFX.map((e) => e.count),
    [-1, 1],
  );
  give(p, cards.remote_dice, 99);
  assert.equal(p.cards[cards.remote_dice], 100);
  assert.equal(view(g, 0).players[0].cardFX.at(-1).count, 99);
  assert.equal(view(g, 1).players[0].cardFX, undefined);
  for (let i = 0; i < 12; i++) give(p, cards.shield);
  assert.equal(p.cardFX.length, 12);
  assert.equal(p.cardFX.at(-1).seq, 15);
});
test("debug commands are never accepted as room actions", () => {
  const g = game(["A", "B"]),
    p = g.players[0];
  for (const op of ["give", "debug", "DICE99"])
    assert(!act(g, p, { op, n: 99, round: g.round }));
  assert.equal(p.cards[cards.remote_dice], 1);
});
