import { hurt, openBox, fate } from "./encounters.js";
export { hurt };
import { tiles, random, walk, land, record, exits } from "./city.js";
export const rules = {
  boxes: 4,
  distance: 18,
  reward: 1200,
  refill: 2,
  premium: 20,
  loan: 3000,
  repayment: 3150,
  term: 10,
};
export function refill(g) {
  if ((g.round - 1) % rules.refill !== 0) return;
  const free = tiles
    .map((_, i) => i)
    .filter((i) => !g.boxes.includes(i) && !g.players.some((p) => p.pos === i));
  while (g.boxes.length < rules.boxes && free.length) {
    const candidates = free.filter((i) =>
      g.boxes.every(
        (j) => Math.hypot(tiles[i].x - tiles[j].x, tiles[i].y - tiles[j].y) > 4,
      ),
    );
    const list = candidates.length ? candidates : free;
    const id = list[random(list.length)];
    g.boxes.push(id);
    free.splice(free.indexOf(id), 1);
  }
}
export function advance(g, p, now, skip = false) {
  p.visit = null;
  p.segmentStart = p.pos;
  p.route = [];
  while (p.remaining) {
    p.route.push(...walk(p, 1));
    p.remaining--;
    const trap = g.traps[p.pos];
    if (trap) {
      delete g.traps[p.pos];
      if (p.sweep)
        record(g, p, "机器娃娃清除" + (trap === "mine" ? "地雷" : "路障"));
      else if (trap === "roadblock") {
        p.remaining = 0;
        record(g, p, "路障拦停");
      } else if (!hurt(g, p, "mine", "mine/" + g.round + "/" + p.pos).blocked)
        p.remaining = 0;
    }
    const office = tiles[p.pos].office;
    if (skip && p.nav && exits(p).length > 1) p.nav = false;
    if (office && (!p.remaining || (!skip && office !== "insurance"))) {
      p.visit = office;
      break;
    }
    if (!skip && p.nav && p.remaining && exits(p).length > 1) {
      p.visit = "navigate";
      p.navEnd = now + 10000;
      break;
    }
  }
  p.travel = (p.travel || 0) + p.route.length;
  if (p.travel >= rules.distance) {
    p.travel -= rules.distance;
    p.cash += rules.reward;
    record(g, p, "环游奖励 +" + rules.reward);
  }
  if (p.remaining) return;
  p.landedAt = now;
  openBox(g, p, p.pos);
  if (tiles[p.pos].base === "fate") fate(g, p);
  else land(g, p);
}
export function insure(g, p) {
  if (p.visit !== "insurance") return false;
  const die = 1 + random(6),
    days = die * 5,
    premium = days * rules.premium;
  p.cover = Math.max(g.round - 1, p.cover) + days;
  p.cash -= premium;
  g.insurance.premiums += premium;
  p.visit = null;
  p.policy = { day: g.round, die, premium };
  record(
    g,
    p,
    "保险骰 " + die + " 点 · 保费 −" + premium + " · 保至第 " + p.cover + " 天",
  );
  return true;
}
export function borrow(g, p) {
  if (p.visit !== "bank" || p.remaining || p.loan) return false;
  p.loan = { due: g.round + rules.term, amount: rules.repayment };
  p.cash += rules.loan;
  record(
    g,
    p,
    "贷款到账 +" +
      rules.loan +
      " · 第 " +
      p.loan.due +
      " 天偿还 " +
      rules.repayment,
  );
  return true;
}
export function closeDay(g) {
  // Low frequency city accident. The target is drawn by the game.
  if (g.round % 5 === 0 && random(2))
    hurt(
      g,
      g.players[random(g.players.length)],
      random(2) ? "fall" : "crash",
      g.round,
    );
  for (const p of g.players) {
    if (p.loan?.due === g.round) {
      p.cash -= p.loan.amount;
      record(g, p, "偿还贷款 −" + p.loan.amount);
      p.loan = null;
    }
    p.injuries = [];
  }
}
