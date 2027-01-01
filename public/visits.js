import { addCoverage } from "./insurance.js";
import { charge, shelfItem } from "./gear.js";
import { take, deck, weightedCard, rarity, give, shopPrices } from "./deck.js";
import { post } from "./ledger.js";
import { hurt, openBox, fate, progress } from "./encounters.js";
export { hurt };
import { coverDebt, enterMarket } from "./economy.js";
import {
  degrees,
  addStudy,
  cityFor,
  random,
  walk,
  land,
  record,
  exits,
} from "./city.js";
export const rules = {
  boxes: 4,
  refill: 2,
  premium: 30,
  insuranceDays: 5,
  loan: 3000,
  repayment: 3150,
  term: 10,
};
export function refill(g) {
  const { tiles } = cityFor(g);
  if ((g.round - 1) % rules.refill !== 0) return;
  const free = tiles
    .map((_, i) => i)
    .filter((i) => !g.boxes.includes(i) && !g.players.some((p) => p.pos === i));
  while (
    g.boxes.filter((i) => !g.drops?.[i]?.until).length < rules.boxes &&
    free.length
  ) {
    const candidates = free.filter((i) =>
      g.boxes.every(
        (j) => Math.hypot(tiles[i].x - tiles[j].x, tiles[i].y - tiles[j].y) > 4,
      ),
    );
    const list = candidates.length ? candidates : free;
    const id = list[random(list.length)];
    g.boxes.push(id);
    (g.drops ??= {})[id] = {
      day: g.round,
      card: Math.random() < 0.9 ? weightedCard(pools[rarity(60, 34)]).id : null,
    };
    free.splice(free.indexOf(id), 1);
  }
}
const pools = [0, 1, 2].map((tier) => deck.filter((c) => c.tier === tier));
export function enterOffice(p, office) {
  p.visit = office;
  delete p.officeDone;
  if (office === "bank") {
    p.bankSerial = (p.bankSerial || 0) + 1;
    p.bankRevision = 0;
  }
  if (office === "market") enterMarket(p);
  if (office === "shop") {
    p.shopSerial = (p.shopSerial || 0) + 1;
    p.rang = false;
    p.shelf = Array.from({ length: 3 + random(3) }, shelfItem);
  }
}
export function buyItem(g, p, slot, serial, lockedCash) {
  if (
    p.visit !== "shop" ||
    p.remaining ||
    cityFor(g).tiles[p.pos].office !== "shop" ||
    !p.roll ||
    p.shopSerial !== serial ||
    !Number.isInteger(slot)
  )
    return false;
  const item = p.shelf?.[slot];
  if (!item || item.sold) return false;
  const card = deck[item.index],
    price = shopPrices[card.id];
  if (!price || p.cash - lockedCash < price) return false;
  item.sold = true;
  post(g, p, -price, 0, "道具商城 · " + card.name, "道具");
  give(p, item.index);
  p.notes.push("你花了 " + price + " 元现金买下「" + card.name + "」。");
  return true;
}
export { degrees };
export const examChance = (level, points) =>
  Math.min(100, Math.round((10 - level) * (1 + points) * 10) / 10);
export function study(g, p) {
  const level = p.degree || 0,
    max = degrees.length - 1;
  if (level === max) {
    p.exam = { day: g.round, level };
    record(g, p, cityFor(g).name + "夜校 · 博士返校分享");
    return;
  }
  const die = random(6) + 1,
    points = addStudy(p, die),
    chance = examChance(level, points);
  const passed = Math.random() * 100 < chance;
  p.degree = level + Number(passed);
  p.study = passed ? 0 : points;
  p.exam = { day: g.round, level: p.degree, die, points, chance, passed };
  record(
    g,
    p,
    cityFor(g).name +
      "夜校 · " +
      (passed ? "升至" + degrees[p.degree] : "保留 " + points + " 点进度"),
  );
}
export function advance(g, p, now, skip = false) {
  const { tiles } = cityFor(g);
  p.visit = null;
  p.segmentStart = p.pos;
  p.route = [];
  while (p.remaining) {
    p.route.push(...walk(p, 1));
    p.remaining--;
    if (p.serial?.id === "S08" && p.serial.day < g.round && exits(p).length > 1)
      p.serial.flag = true;
    const trap = g.traps[p.pos];
    if (trap) {
      delete g.traps[p.pos];
      if (trap === "roadblock") {
        p.remaining = 0;
        record(g, p, "路障拦停");
      } else if (!hurt(g, p, "mine", "mine/" + g.round + "/" + p.pos).blocked)
        p.remaining = 0;
    }
    if (p.moveId === "brake" && p.remaining && exits(p).length > 1) {
      p.remaining = 0;
      record(g, p, "路口刹车 · 明天可选方向");
    }
    if (p.net && p.remaining && openBox(g, p, p.pos)) {
      take(p, "net");
      p.net = false;
      record(g, p, "捞捞网 · 已收网");
    }
    const office = tiles[p.pos].office;
    if (skip && p.nav && p.remaining && exits(p).length > 1) p.nav = false;
    if (skip && p.remaining && office === "bank") coverDebt(g, p);
    if (
      office &&
      !(skip && office === "shop") &&
      (!p.remaining || (!skip && office !== "insurance" && office !== "shop"))
    ) {
      enterOffice(p, office);
      break;
    }
    if (!skip && p.nav && p.remaining && exits(p).length > 1) {
      p.visit = "navigate";
      p.navEnd = now + 10000;
      break;
    }
  }
  if (p.remaining) return;
  if (p.net) {
    if (p.netDay === g.round) p.active = false;
    p.net = false;
    record(g, p, "空网 · 已退回捞捞网");
  }
  p.landedAt = now;
  openBox(g, p, p.pos);
  const site = p.pos,
    t = g.board[tiles[site].parcel];
  if (tiles[site].base === "school") study(g, p);
  if (tiles[site].base === "charge") charge(g, p);
  if (tiles[site].base === "fate") fate(g, p, now);
  else land(g, p);
  progress(g, p, t);
  p.lastTrip = {
    day: g.round,
    store: t.big && t.lv > 0 && t.owner === p.id,
    one: !p.moveId && p.dice.length === 1 && p.dice[0] === 1 && p.roll === 1,
  };
}
export function insure(g, p) {
  if (p.visit !== "insurance" || p.remaining || p.rentDue) return false;
  const die = 1 + random(6),
    days = die * rules.insuranceDays,
    premium = days * rules.premium;
  const start = Math.max(g.round, p.cover + 1);
  const coverage = addCoverage(g, p, days);
  post(g, p, -premium, 0, "海湾保险 · 保费");
  g.insurance.premiums += premium;
  p.visit = null;
  const message = `掷出 ${die} 点，已付 ${premium} 元现金。${coverage}`;
  if (!p.auto) p.landingReceipt = "insurance/" + g.round;
  p.policy = {
    day: g.round,
    die,
    premium,
    message,
    days,
    start,
    until: p.cover,
  };
  record(g, p, message, p.name + "在海湾保险办好了保险。");
  return true;
}
export function borrow(g, p) {
  if (p.visit !== "bank" || p.remaining || p.loan) return false;
  p.loan = { due: g.round + rules.term, amount: rules.repayment };
  post(g, p, rules.loan, 0, "银行贷款到账", "贷款");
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
  for (const p of g.players) {
    if (p.loan?.due === g.round) {
      post(g, p, -p.loan.amount, 0, "自动偿还贷款", "贷款");
      record(
        g,
        p,
        "银行已从你的现金中扣除 " + p.loan.amount + " 元，贷款还清了。",
      );
      p.loan = null;
    }
    p.injuries = [];
  }
}
