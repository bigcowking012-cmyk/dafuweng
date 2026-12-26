import {
  assets,
  order,
  goods,
  market,
  held,
  reserve,
  trade,
  factory,
  capacity,
  stocks,
  economy,
} from "./economy.js";
import { advance, insure, borrow, refill, closeDay } from "./visits.js";
export { goods, market, held, reserve, trade, factory, capacity };
import {
  streets,
  parcel,
  boardSize,
  tiles,
  random,
  exits,
  record,
  businesses,
  cost,
  upgrade,
} from "./city.js";
export const defaultDays = 300,
  extensionDays = 50;
export const joinSeconds = 10,
  bidSeconds = 20;
const openingCash = 15000,
  openingBank = 12000;
export function balances(g, p) {
  const property = g.board.reduce(
    (v, t) =>
      v + (t.owner === p.id ? t.price + (t.big ? t.lv * 700 : t.lv * 350) : 0),
    0,
  );
  const shares = assets(g).reduce(
    (v, [k, f]) => v + f.price * (p.hold[k] || 0),
    0,
  );
  const pending = g.auctions[parcel(p.pos)]?.members.includes(p.id)
    ? g.board[parcel(p.pos)].price
    : 0;
  return {
    现金: p.cash,
    存款: p.bank,
    地产: property,
    持股: shares,
    珍藏品: p.art,
    贷款: -(p.loan?.amount || 0),
    竞购预付: pending,
  };
}
export const worth = (g, p) =>
  Object.values(balances(g, p)).reduce((sum, n) => sum + n, 0);
export function game(names, limit = defaultDays) {
  const players = names.map((name, id) => ({
    id,
    name,
    pos: 0,
    from: null,
    direction: null,
    cash: openingCash,
    bank: openingBank,
    art: 0,
    hold: {},
    basis: {},
    visit: null,
    remaining: 0,
    cover: 0,
    loan: null,
    injuries: [],
    roll: 0,
    dice: [],
    controlled: false,
    boost: 0,
    ready: false,
    orders: {},
    cards: [1, 0, 0],
    bonus: 0,
    route: [],
    notes: [],
    effect: "",
    managed: false,
    opening: openingCash + openingBank,
    receipts: [],
  }));
  const g = {
    players,
    stocks: stocks(),
    boxes: [],
    insurance: { premiums: 0, claims: 0 },
    board: tiles.slice(0, boardSize).map((t) => ({ ...t })),
    streets: streets.map((s) => ({ ...s })),
    firms: goods.map((_, k) => factory(k)),
    auctions: {},
    paymentId: 0,
    payments: [],
    round: 1,
    limit,
    live: [],
    log: [
      "停在岔路可选方向，途经时随机。",
      "每走 18 步领取 1,200。试试遥控骰！",
    ],
    over: false,
  };
  refill(g);
  return g;
}
export function nextDay(g) {
  g.round++;
  refill(g);
}
export function extend(g, round) {
  if (!g.over || g.final || !g.limit || g.round !== round) return false;
  g.limit += extensionDays;
  g.over = false;
  nextDay(g);
  return true;
}
export function locked(g, p) {
  const a = g.auctions[parcel(p.pos)];
  return a?.offers[p.id] != null
    ? a.offers[p.id] - g.board[parcel(p.pos)].price
    : 0;
}
function commitSale(g, i, a) {
  const t = g.board[i],
    best = Math.max(...a.members.map((id) => a.offers[id] ?? t.price));
  const tied = a.members.filter((id) => (a.offers[id] ?? t.price) === best);
  const winner = g.players[tied[random(tied.length)]];
  t.owner = winner.id;
  t.lv = 0;
  t.kind = t.big ? a.kinds[winner.id] : -1;
  winner.managed = true;
  winner.cash -= best - t.price;
  for (const id of a.members)
    if (id !== winner.id) {
      const loser = g.players[id];
      loser.cash += t.price;
      record(g, loser, "落标 · 退回 " + t.price);
    }
  record(
    g,
    winner,
    "购入 " +
      t.name +
      (t.big ? "地皮 · 规划" + businesses[t.kind][0] : "") +
      " −" +
      best,
  );
  if (a.members.length > 1)
    for (const id of a.members) {
      g.players[id].receipts.push({
        key: [g.round, i, a.end].join("/"),
        name: t.name,
        winner: winner.name,
        won: winner.id === id,
        price: best,
        base: t.price,
      });
    }
  delete g.auctions[i];
}
export function expire(g, now = Date.now()) {
  const done = g.players.every((p) => p.ready && !p.remaining);
  for (const [i, a] of Object.entries(g.auctions)) {
    if (a.phase === "join" && (done || now >= a.end)) {
      if (a.members.length === 1) {
        commitSale(g, i, a);
        continue;
      }
      a.phase = "bid";
      a.end = Math.min(now, a.end) + bidSeconds * 1000;
      for (const id of a.members) {
        const p = g.players[id];
        if (p.auto)
          a.offers[id] = g.board[i].price + Math.min(random(6) * 100, p.cash);
      }
    }
    if (
      a.phase === "bid" &&
      (now >= a.end || a.members.every((id) => a.offers[id] != null))
    )
      commitSale(g, i, a);
  }
}
// Cash is checked separately so an eligible visitor can see the shortfall.
export function purchaseOpen(g, p, now = Date.now()) {
  const t = g.board[parcel(p.pos)],
    a = g.auctions[parcel(p.pos)];
  return !!(
    p.roll &&
    !p.remaining &&
    !p.ready &&
    !p.managed &&
    !g.over &&
    t.price &&
    t.owner < 0 &&
    (!a || (a.phase === "join" && now < a.end && !a.members.includes(p.id)))
  );
}
export function upgradeOpen(g, p) {
  const t = g.board[parcel(p.pos)];
  return !!(
    p.roll &&
    !p.remaining &&
    !g.over &&
    !p.ready &&
    !p.managed &&
    t.owner === p.id &&
    upgrade(t)
  );
}
export function act(g, p, a, now = Date.now()) {
  if (!p || g.over || a.round !== g.round) return false;
  const { op, n, k } = a;
  const t = g.board[parcel(p.pos)],
    sale = g.auctions[parcel(p.pos)];
  if (op === "bid") {
    if (
      !sale ||
      sale.phase !== "bid" ||
      now >= sale.end ||
      !sale.members.includes(p.id) ||
      sale.offers[p.id] != null ||
      !Number.isSafeInteger(n) ||
      n < t.price ||
      n > t.price + p.cash
    )
      return false;
    sale.offers[p.id] = n;
    return true;
  }
  if (p.ready) return false;
  if (op === "resume" && p.remaining && n === p.pos) {
    advance(g, p, now);
    return true;
  }
  if (op === "insure") return insure(g, p);
  if (op === "loan") return borrow(g, p);
  if (p.remaining && !["order", "transfer"].includes(op)) return false;
  if (p.visit === "insurance" && ["buy", "build", "ready"].includes(op)) {
    if (op === "buy" && !purchaseOpen(g, p, now)) return false;
    if (op === "build" && (!upgradeOpen(g, p) || k != null)) return false;
    insure(g, p);
    if (op !== "ready" && p.cash < (op === "buy" ? t.price : cost(t)))
      return true;
  }
  if (op === "direction" && exits(p).length > 1 && exits(p).includes(n)) {
    p.direction = n;
    return true;
  }
  if (op === "roll" && !p.roll) {
    if (
      n != null &&
      (!Number.isInteger(n) || n < 1 || n > 7 || !p.cards[n === 7 ? 1 : 0])
    )
      return false;
    if (n != null) p.cards[n === 7 ? 1 : 0]--;
    p.controlled = n != null && n !== 7;
    p.dice = n === 7 ? [1 + random(6), 1 + random(6)] : [n ?? 1 + random(6)];
    p.boost = n == null ? p.bonus : 0;
    p.roll = p.dice.reduce((sum, x) => sum + x, p.boost);
    if (n == null) p.bonus = 0;
    p.rolledAt = now;
    p.remaining = p.roll;
    advance(g, p, now);
  } else if (op === "ready" && p.roll) {
    p.ready = true;
    p.visit = null;
  } else if (op === "buy" && purchaseOpen(g, p, now) && p.cash >= t.price) {
    if (t.big && (!Number.isInteger(k) || !businesses[k])) return false;
    const auction = (g.auctions[parcel(p.pos)] ??= {
      phase: "join",
      end: now + joinSeconds * 1000,
      members: [],
      offers: {},
      kinds: {},
    });
    auction.members.push(p.id);
    auction.kinds[p.id] = k;
    p.cash -= t.price;
    p.managed = true;
    record(g, p, "认购 " + t.name + " · 已扣 " + t.price);
  } else if (op === "build" && k == null && upgradeOpen(g, p)) {
    const amount = cost(t);
    if (p.cash < amount) return false;
    const news = t.big
      ? !t.lv
        ? t.name +
          businesses[t.kind][0] +
          "开业，" +
          [
            "早餐面包订单送到食品厂",
            "商场迎来服装品牌入驻",
            "新店开始采购设备",
          ][Math.min(t.kind, 2)]
        : null
      : t.name + "装修新居，带动" + goods[g.streets[t.street].type] + "消费";
    if (news) g.live.unshift(news);
    t.lv++;
    p.cash -= amount;
    p.managed = true;
    record(g, p, t.name + " 升至 " + t.lv + " 级 −" + amount);
  } else if (!Number.isSafeInteger(n)) return false;
  else if (
    op === "transfer" &&
    p.visit === "bank" &&
    n &&
    (n < 0 || p.cash - locked(g, p) >= n) &&
    p.bank + n >= reserve(g, p)
  ) {
    p.bank += n;
    p.cash -= n;
  } else if (op === "order") return order(g, p, k, n);
  else return false;
  return true;
}
export function autoFinish(g, p, now = Date.now()) {
  if (!p.roll) act(g, p, { op: "roll", round: g.round }, now);
  if (p.remaining) advance(g, p, now, true);
  insure(g, p);
  p.visit = null;
}
export function bot(g, p, now = Date.now()) {
  p.auto = true;
  const play = (op, n, k) => act(g, p, { round: g.round, op, n, k }, now);
  const start = p.pos,
    route = [];
  play("roll");
  do {
    route.push(...p.route);
    if (p.visit === "bank" && p.cash < 6000)
      play("transfer", -Math.min(3000, p.bank - reserve(g, p)));
    if (p.visit === "market")
      play("order", 1 + random(2), random(g.firms.length));
    if (p.visit === "stock") play("order", 1, "s" + random(2));
    if (!p.remaining) break;
    play("resume", p.pos);
  } while (true);
  p.route = route;
  p.segmentStart = start;
  const t = g.board[parcel(p.pos)];
  if (t.price && t.owner < 0) play("buy", 0, random(businesses.length));
  if (t.owner === p.id) play("build");
  play("ready");
}
export function view(g, id) {
  const auctions = {};
  for (const [i, a] of Object.entries(g.auctions))
    auctions[i] = {
      phase: a.phase,
      end: a.end,
      members: a.members,
      offers: a.offers[id] == null ? {} : { [id]: a.offers[id] },
    };
  return {
    ...g,
    auctions,
    players: g.players.map((p, i) => {
      if (i === id) return p;
      const { orders, basis, notes, direction, report, receipts, ...shown } = p;
      return shown;
    }),
  };
}
export function settle(g) {
  if (g.over || Object.keys(g.auctions).length) return;
  const ps = g.players;
  for (const p of ps) autoFinish(g, p);
  closeDay(g);
  const log = [...g.live],
    notes = ps.map((p) => p.notes);
  g.live = [];
  for (const [i, s] of g.streets.entries()) {
    const lv = g.board.reduce((sum, t) => sum + (t.street === i ? t.lv : 0), 0);
    s.pop = streets[i].pop + (s.big ? 0 : lv * 90);
    s.ec = streets[i].ec + lv * 3 + random(9) - 4;
  }
  for (const t of g.board)
    if (t.price) {
      const s = g.streets[t.street],
        base = streets[t.street];
      t.price =
        Math.round(
          (t.base *
            (1 +
              0.4 * ((s.big ? 1 : s.pop / base.pop) - 1) +
              0.4 * (s.ec / base.ec - 1))) /
            10,
        ) * 10;
    }
  economy(g, log, notes);
  for (const p of ps) {
    p.report = notes[p.id];
    p.delta = worth(g, p) - p.opening;
    p.opening = worth(g, p);
    p.notes = [];
    p.managed = false;
    p.effect = "";
    p.route = [];
    p.roll = 0;
    p.dice = [];
    p.controlled = false;
    p.boost = 0;
    p.orders = {};

    p.ready = false;
  }
  g.log = [
    "第 " +
      g.round +
      " 轮结算 · " +
      (log.length ? log.length + " 项动态" : "风平浪静"),
    ...log,
    ...g.log,
  ].slice(0, 55);
  if (g.endRequested) {
    g.over = true;
    g.final = true;
  } else if (g.round === g.limit) g.over = true;
  else nextDay(g);
}
