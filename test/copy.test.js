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
    "掷出 3 点，已付 300 元现金。人身保险续保 15 天，保到第 35 天",
  );
  assert.equal(p.notes.at(-1), p.policy.message);
  assert.equal(
    insuranceStatus(g.round, p.cover),
    "还剩 25 天（含今天），第 35 天结束时到期",
  );
  assert.equal(insure(g, p), false);
  assert.equal(p.cash, cash - 300);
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
    assert.deepEqual(row.slice(6, 8), [card.timing, card.description], card.id);
  }
});
