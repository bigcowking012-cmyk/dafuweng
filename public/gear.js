import { claim } from "./insurance.js";
import {
  deck,
  cards,
  choose,
  weightedCard,
  rarity,
  take,
  shopPrices,
} from "./deck.js";
import { cityFor, record, random, rent } from "./city.js";
import { post } from "./ledger.js";
import { checkout } from "./stays.js";

export const models = {
  ebike: ["早市青柠", "海盐汽水", "橘子快递", "晚霞邮差"],
  car: ["晴湾敞篷", "灯塔老爷车", "浪花跑车", "椰林吉普"],
};
export const pricePerStep = 50;
export const chargeSteps = (g, p) =>
  p.charge?.day === g.round && p.vehicle ? p.charge.steps : 0;
export const powered = (g, p) =>
  p.turtle !== g.round && p.drive !== false && p.vehicle?.id;
export const adjusted = (g, p, n) =>
  Math.max(1, n + chargeSteps(g, p) - (p.slow || 0));
export function charge(g, p) {
  if (!p.vehicle) return;
  const steps = 1 + random(6),
    fee = pricePerStep * steps;
  post(g, p, -fee, 0, "充电站 · " + steps + " 点", "交通");
  p.charge = { day: g.round + 1, steps, fee };
  record(
    g,
    p,
    "充电站 · " + steps + " 点 · 现金 −" + fee + " · 明天 +" + steps + " 步",
  );
}
export function loseVehicle(g, p) {
  if (!p.vehicle) return "";
  const { id } = p.vehicle;
  delete p.vehicle;
  delete p.charge;
  let result = "你的" + deck[cards[id]].name + "没了，接下来要步行。";
  if (p.cover >= g.round) {
    const price = shopPrices[id];
    claim(g, p, price, deck[cards[id]].name);

    result += "保险公司按商城价赔了 " + price + " 元，钱已存入银行。";
  }
  return result;
}
export function shelfItem() {
  const tier = rarity(75, 20);
  return {
    index: weightedCard(deck.filter((c) => c.tier === tier)).index,
    sold: false,
  };
}
const swappable = (c, k) =>
  c.drawWeight > 0 &&
  c.id !== "barter" &&
  c.index !== k &&
  c.tier === deck[k].tier;
export function lots(g, p, empty) {
  return g.board.filter(
    (t) =>
      t.price &&
      t.owner === p.id &&
      !t.big &&
      (t.lv === 0) === empty &&
      !t.sealed &&
      !t.queued &&
      !g.auctions[t.parcel] &&
      t.changed !== g.round,
  );
}
export function relocation(g, a, b) {
  const from = g.board[a],
    to = g.board[b];
  const after = {
    ...g,
    board: g.board.map((t) =>
      t === from
        ? { ...t, lv: 0 }
        : t === to
          ? { ...t, lv: from.lv, renovation: from.renovation }
          : t,
    ),
  };
  return [from, to].map(
    (t) =>
      t.name + " ¥" + rent(t, g) + " → " + rent(after.board[t.parcel], after),
  );
}
const reversible = (p) =>
  !p.stay && p.from != null && cityFor(p).neighbors[p.pos].length === 2;
function zones(g) {
  const { tiles } = cityFor(g);
  const open = tiles.flatMap((t, i) =>
    !g.boxes.includes(i) && !g.traps[i] && !g.players.some((q) => q.pos === i)
      ? [i]
      : [],
  );
  return [0, 1, 2, 3]
    .map((d) => open.filter((i) => tiles[i].d === d))
    .filter((xs) => xs.length);
}
export function gearTargets(g, p, id) {
  switch (id) {
    case "home":
      return g.board
        .filter((t) => !t.big && t.lv && t.owner === p.id && t.parcel !== p.pos)
        .map((t) => t.parcel);
    case "crane":
      return lots(g, p, true).length
        ? lots(g, p, false).map((t) => t.parcel)
        : [];
    case "barter":
      return deck
        .filter(
          (c) =>
            c.drawWeight > 0 &&
            c.id !== "barter" &&
            p.cards[c.index] - reserved(p, c.id) >= 2 &&
            deck.filter((x) => swappable(x, c.index)).length >= 2,
        )
        .map((c) => c.index);
  }
}
export function gearEnabled(g, p, id) {
  switch (id) {
    case "ebike":
    case "car":
      return !p.stay && p.vehicle?.id !== id;
    case "bell":
      return p.visit === "shop" && !p.rang && p.shelf?.some((x) => !x.sold);
    case "net":
      return !p.net && !p.stay;
    case "checkout":
      return p.stay?.type === "hotel" && p.hotelDay === g.round && !p.roll;
    case "mail":
      return p.cash > 0;
    case "reverse":
      return !g.reverseDay && g.players.some(reversible);
    case "airdrop":
      return !g.airdrop && zones(g).length >= 2;
  }
  return true;
}
export function useGear(g, p, id, k, now, locked) {
  const { tiles } = cityFor(g);
  switch (id) {
    case "ebike":
    case "car":
      if (!Number.isInteger(k) || !models[id][k]) return false;
      delete p.charge;
      p.vehicle = { id, skin: k };
      p.drive = true;
      return models[id][k] + " · 掷骰前可关闭加成";
    case "net":
      p.net = true;
      return "捞捞网已挂起，捡到道具后自动收网";
    case "bell":
      p.shelf = p.shelf.map((item) => (item.sold ? item : shelfItem()));
      p.shopSerial++;
      p.rang = true;
      return "没买过的商品都换成了新货。";
    case "mail":
      if (!Number.isSafeInteger(k) || k < 1 || k > p.cash - locked)
        return false;
      post(g, p, -k, k, "代存信封", "转账");
      return `你把 ${k} 元现金存进了银行。`;
    case "checkout":
      p.stay.until = g.round;
      delete p.hotelDay;
      checkout(g, p);
      return "从酒店门口出发";
    case "crane": {
      if (!Number.isSafeInteger(k)) return false;
      const a = lots(g, p, false).find(
          (t) => t.parcel === Math.floor(k / g.board.length),
        ),
        b = lots(g, p, true).find((t) => t.parcel === k % g.board.length);
      if (!a || !b) return false;
      b.lv = a.lv;
      a.lv = 0;
      if (a.renovation) b.renovation = a.renovation;
      delete a.renovation;
      a.changed = b.changed = g.round;
      return `你把 ${b.lv} 级住宅从${a.name}搬到了${b.name}，原来的地空出来了。`;
    }
    case "barter": {
      const pool = deck.filter((c) => swappable(c, k)),
        one = weightedCard(pool);
      take(p, deck[k].id);
      p.choice = {
        id,
        options: [one.index, weightedCard(pool.filter((c) => c !== one)).index],
        end: now + 10000,
      };
      return `你交出了「${deck[k].name}」，请从两件新道具里挑一件。`;
    }
    case "reverse":
      g.reverseDay = g.round + 1;
      return "第 " + g.reverseDay + " 天全城掉头";
    case "airdrop": {
      const places = zones(g);
      const prizes = deck.filter((c) => c.tier === 1);
      const items = [0, 1].map(() => ({
        pos: choose(places.splice(random(places.length), 1)[0]),
        card: weightedCard(prizes).id,
      }));
      g.airdrop = { items, start: g.round + 1, end: g.round + 3 };
      return (
        "明日空投 · " +
        items
          .map(
            (x) =>
              tiles[tiles[x.pos].parcel].name + " " + deck[cards[x.card]].name,
          )
          .join("、")
      );
    }
  }
  return false;
}
export function openDay(g) {
  if (g.reverseDay === g.round) {
    for (const p of g.players)
      if (reversible(p)) {
        p.direction = p.from;
        p.from = cityFor(g).neighbors[p.pos].find((i) => i !== p.direction);
        p.notes.push("全城掉头 · 已沿来路转向");
      }
    delete g.reverseDay;
    g.announcements.push("全城掉头 · 直路上的玩家沿来路返回，岔路口的人不变");
  }
  for (const p of g.players) if (p.charge?.day < g.round) delete p.charge;
  const air = g.airdrop;
  if (!air) return;
  if (air.start === g.round) {
    for (const { pos, card } of air.items) {
      g.boxes.push(pos);
      (g.drops ??= {})[pos] = { day: g.round, card, until: air.end };
    }
    g.announcements.push("烟花空投已落地 · 限时 3 天");
  } else if (air.end < g.round) {
    for (const { pos } of air.items)
      if (g.drops[pos]?.until === air.end) {
        delete g.drops[pos];
        g.boxes = g.boxes.filter((i) => i !== pos);
      }
    delete g.airdrop;
  }
}

export const reserved = (p, id) =>
  Number((p.net && id === "net") || p.planned?.id === id);
