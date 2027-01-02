import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fixedFunds as game } from "../fixtures/funds.js";
import { insure } from "../public/visits.js";
import { insureFree } from "../public/encounters.js";
import { insuranceStatus, insuredDays } from "../public/insurance.js";
import { deck } from "../public/deck.js";

test("free cover counts today, renews through the final day and restarts after a lapse", () => {
  const g = game(["甲", "乙"]),
    p = g.players[0];
  g.round = 11;
  assert.equal(
    insureFree(g, p),
    "人身保险从今天起保 10 天，保到第 20 天（免费）",
  );
  assert.equal(insuredDays(11, p.cover), 10);
  assert.equal(insureFree(g, p), "人身保险续保 10 天，保到第 30 天（免费）");
  g.round = 30;
  assert.equal(
    insuranceStatus(g.round, p.cover),
    "今天仍有保险，今天结束时到期",
  );
  assert.equal(insureFree(g, p), "人身保险续保 10 天，保到第 40 天（免费）");
  g.round = 41;
  assert.equal(insuranceStatus(g.round, p.cover), "当前未投保");
  assert.equal(
    insureFree(g, p),
    "人身保险从今天起保 10 天，保到第 50 天（免费）",
  );
});
test("insurance receipt and log agree on the roll, cash paid and new end date", (t) => {
  const g = game(["甲", "乙"]),
    p = g.players[0],
    cash = p.cash;
  g.round = 11;
  p.cover = 20;
  p.visit = "insurance";
  t.mock.method(Math, "random", () => 0.4);
  assert.equal(insure(g, p), true);
  assert.equal(
    p.policy.message,
    "掷出 3 点，已付 450 元现金。人身保险续保 15 天，保到第 35 天",
  );
  assert.equal(p.notes.at(-1), p.policy.message);
  assert.equal(
    insuranceStatus(g.round, p.cover),
    "还剩 25 天（含今天），第 35 天结束时到期",
  );
  assert.equal(insure(g, p), false);
  assert.equal(p.cash, cash - 450);
});
test("the item reference matches the timing and description on every card", () => {
  const rows = readFileSync(
    new URL("../docs/items.md", import.meta.url),
    "utf8",
  )
    .split("\n")
    .filter((s) => /^\| \d+ \|/.test(s))
    .map((s) => s.split("|").map((c) => c.trim()));
  assert.equal(rows.length, deck.length);
  for (const card of deck) {
    const row = rows.find((r) => Number(r[1]) === card.no);
    assert.deepEqual(
      row.slice(6, 9),
      [String(card.drawWeight), card.timing, card.description],
      card.id,
    );
  }
});

import { land, deliver } from "../public/city.js";
import { cards, give } from "../public/deck.js";
import { view } from "../public/game.js";

function construction() {
  const g = game(["阿浪", "钱多多"]);
  g.round = 64;
  const [owner, p] = g.players;
  const company = g.board.find(
    (t) => t.big && t.price && t.name === "中央公园",
  );
  Object.assign(company, { owner: owner.id, lv: 1, kind: 2 });
  const site = g.board.find((t) => !t.big && t.price);
  Object.assign(site, { owner: p.id, lv: 2 });
  p.pos = company.parcel;
  return { g, p, site, owner, company };
}
test("a day 64 construction order explains the fee, chosen property and delivery only to its customer", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.75);
  const { g, p, site, owner } = construction();
  const cash = p.cash,
    bank = owner.bank;
  land(g, p);
  const s = p.serviceNotice;
  assert.match(s.payment, /700 元施工费.*阿浪/);
  assert.match(s.result, /第 69 天.*随机.*升 1 级/);
  assert.match(s.extra, /订单会保留/);
  assert.equal(cash - p.cash, 700);
  assert.equal(owner.bank - bank, 550);
  assert.equal(view(g, 0).players[1].serviceNotice, undefined);
  g.round = 68;
  deliver(g, p);
  assert.equal(site.lv, 2);
  g.round = 69;
  deliver(g, p);
  deliver(g, p);
  assert.equal(site.lv, 3);
  assert.equal(cash - p.cash, 700);
  assert.equal(p.workReport.lines.length, 1);
  assert.ok(p.workReport.lines[0].includes(site.name));
  assert.match(p.workReport.lines[0], /2 级升到了 3 级/);
  assert.equal(view(g, 0).players[1].workReport, undefined);
});
test("no project leaves a coupon intact, discounted work can wait and exclude a large site", (ctx) => {
  ctx.mock.method(Math, "random", () => 0.75);
  const { g, p, site, company } = construction();
  site.lv = 5;
  give(p, cards.consumption_coupon);
  const cash = p.cash;
  land(g, p);
  assert.equal(p.cash, cash);
  assert.equal(p.cards[cards.consumption_coupon], 1);
  assert.match(p.serviceNotice.payment, /没有收施工费/);
  site.lv = 4;
  land(g, p);
  assert.match(p.serviceNotice.payment, /省了 350 元.*350 元施工费/);
  site.lv = 5;
  g.round = 69;
  deliver(g, p);
  assert.match(p.workReport.lines[0], /保留订单/);
  assert.deepEqual(p.jobs, [69]);
  const lot = g.board.find((t) => t !== company && t.big && t.price);
  Object.assign(lot, { owner: p.id, lv: 0 });
  g.round = 70;
  deliver(g, p);
  assert.deepEqual(p.jobs, [69]);
  assert.equal(lot.lv, 0);
  assert.equal(p.cash, cash - 350);
});
test("a research failure separates the owner's cost from the visitor's fee", (t) => {
  const { g, p, owner, company } = construction();
  company.kind = 3;
  t.mock.method(Math, "random", () => 0);
  land(g, p);
  assert.match(p.serviceNotice.result, /研发失败/);
  assert.match(p.serviceNotice.payment, /250 元研发费/);
  assert.doesNotMatch(p.serviceNotice.text, /经营成本/);
  assert.match(owner.notes.at(-1), /40 元.*210 元/);
  owner.pos = company.parcel;
  company.changed = g.round;
  land(g, owner);
  assert.match(owner.serviceNotice.payment, /经营成本 40 元/);
});
