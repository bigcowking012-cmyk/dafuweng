import { post, entry } from "./ledger.js";
import { enqueue, candidates } from "./auction.js";
import { choose, rarity, take, drawCard, powers, fates } from "./deck.js";
import { record, canImprove, improve, damage } from "./city.js";
import { assets, reserve } from "./economy.js";

const accidents = {
  fall: ["意外摔伤", 300],
  bomb: ["炸弹致伤", 600],
  crash: ["交通事故", 800],
  mine: ["地雷", 800],
};
export function hurt(g, p, type, id) {
  const hit = accidents[type];
  if (!hit || p.injuries.includes(id)) return;
  p.injuries.push(id);
  const [name, value] = hit;
  let result = "护身卡挡下" + name + " · 净损失 0";
  const blocked = take(p, "shield");
  if (!blocked) {
    post(g, p, -value, 0, name);
    p.accident = { id, covered: p.cover >= g.round, value };
    const covered = p.cover >= g.round;
    if (covered) {
      post(
        g,
        p,
        type === "mine" ? 0 : value,
        type === "mine" ? value : 0,
        "保险赔付 · " + name,
      );
      g.insurance.claims += value;
    }
    result =
      name +
      " −" +
      value +
      (covered
        ? " · 赔付" +
          (type === "mine" ? "入存款" : "现金") +
          " +" +
          value +
          " · 净损失 0"
        : " · 净损失 " + value);
  }
  record(g, p, result);
  return { blocked, result };
}
export function insureFree(g, p) {
  p.cover = Math.max(p.cover, g.round - 1) + 10;
  return "保障延至第 " + p.cover + " 天";
}
export function openBox(g, p, pos) {
  const i = g.boxes.indexOf(pos);
  if (i < 0) return false;
  g.boxes.splice(i, 1);
  const card = drawCard(p);
  p.reward = { day: g.round, kind: card.index };
  record(g, p, "打开礼盒 · " + card.name + " +1");
  return true;
}
const cash = (amount) => (p) => {
  p.cash += amount;
  return "现金 " + (amount >= 0 ? "+" : "") + amount;
};
const portion = (value, rate, cap = 1500) =>
  Math.min(cap, Math.floor((Math.max(0, value) * rate) / 100));
function effects(g, p, key) {
  const own = g.board.filter((t) => !t.queued && !t.big && t.owner === p.id);
  const up = own.filter((t) => canImprove(g, t)),
    down = own.filter((t) => t.lv > 0);
  const held = p.cards.flatMap((n, i) => Array(n).fill(i));
  const interest = portion(p.bank, 5),
    tax = portion(p.cash, 3),
    charge = Math.min(p.bank - reserve(g, p), portion(p.bank, 3, 1000));
  const value = assets(g).reduce(
    (s, [i, f]) => s + (p.hold[i] || 0) * f.price,
    0,
  );
  return {
    found_cash: cash(500),
    bonus: cash(800),
    tax_refund: cash(1200),
    inheritance: cash(1800),
    jackpot: cash(3000),
    deposit_bonus:
      p.bank > 0 &&
      (() => {
        p.bank += interest;
        return "存款 +" + interest;
      }),
    investment_subsidy: value > 0 && cash(portion(value, 5)),
    renovation:
      up.length &&
      (() => {
        const t = choose(up);
        improve(g, t);
        return t.name + " 免费升至 " + t.lv + " 级";
      }),
    rare_card: () => drawCard(p, 1).name + " +1",
    insurance_gift: () => insureFree(g, p),
    travel_bonus: () => {
      p.bonus += 2;
      return "下次普通骰 +2 步";
    },
    antique: () => {
      p.art += 800;
      return "珍藏品 +800";
    },
    fine: cash(-500),
    repair: cash(-600),
    dinner: cash(-900),
    cash_tax: tax && cash(-tax),
    bank_fee:
      charge > 0 &&
      (() => {
        p.bank -= charge;
        return "存款 −" + charge;
      }),
    property_damage: down.length && (() => damage(g, choose(down))),
    lost_card:
      held.length &&
      (() => {
        const i = choose(held);
        p.cards[i]--;
        return powers[i] + " −1";
      }),
    fall: () => hurt(g, p, "fall", key).result,
    crash: () => hurt(g, p, "crash", key).result,
    traffic_delay: () => {
      p.slow = 2;
      return "下次移动 −2 步，至少 1 步";
    },
    save_cash: () => {
      const sum = Math.min(
        portion(p.cash, 20, 2000),
        Math.max(0, p.cash - (p.rentDue?.amount || 0)),
      );
      p.cash -= sum;
      p.bank += sum;
      return "现金转存 " + sum;
    },
    ordinary_day: () => "海风正好，今天一路平安。",
  };
}
export function fate(g, p) {
  const key = "fate/" + g.round + "/" + p.id;
  if (p.fate?.key === key) return;
  const pool = effects(g, p, key),
    tier = rarity(70, 25);
  if (tier === 2 && candidates(g).length)
    for (const id of [
      "city_expropriation",
      "citywide_expropriation",
      "forced_auction",
    ])
      pool[id] = () => enqueue(g, id, p);
  const event = choose(fates.filter((e) => e.tier === tier && pool[e.id]));
  const before = [p.cash, p.bank];
  const result = pool[event.id](p);
  if (!["fall", "crash"].includes(event.id)) {
    const dc = p.cash - before[0],
      db = p.bank - before[1];
    if (dc || db)
      entry(g, p, dc, db, "命运 · " + event.name, dc === -db ? "转账" : "其他");
  }
  p.fate = { ...event, key, day: g.round, result };
  record(g, p, "命运 · " + event.name + " · " + result);
}
