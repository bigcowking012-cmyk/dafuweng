import { tiles, random, walk, land, record, powers } from "./city.js";
export const rules = {
  boxes: 4,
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
    const office = tiles[p.pos].office;
    if (office && (!p.remaining || (!skip && office !== "insurance"))) {
      p.visit = office;
      break;
    }
  }
  p.travel = (p.travel || 0) + p.route.length;
  if (p.travel >= 18) {
    p.travel -= 18;
    p.cash += 1200;
    record(g, p, "环游奖励 +1200");
  }
  if (p.remaining) return;
  p.landedAt = now;
  const box = g.boxes.indexOf(p.pos);
  if (box >= 0) {
    g.boxes.splice(box, 1);
    const k = random(3);
    p.cards[k]++;
    p.reward = { day: g.round, kind: k };
    record(g, p, "打开礼盒 · " + powers[k] + " +1");
  }
  land(g, p);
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
const accidents = {
  fall: ["意外摔伤", 300],
  bomb: ["炸弹致伤", 600],
  crash: ["交通事故", 800],
};
// Call only after defenses resolve. Each victim is paid once per incident.
export function hurt(g, p, type, id) {
  const accident = accidents[type];
  if (!accident || p.injuries.includes(id)) return;
  p.injuries.push(id);
  const [name, amount] = accident;
  p.cash -= amount;
  const covered = p.cover >= g.round;
  if (covered) {
    p.cash += amount;
    g.insurance.claims += amount;
  }
  record(
    g,
    p,
    name + " −" + amount + (covered ? " · 保险赔付 +" + amount : ""),
  );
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
