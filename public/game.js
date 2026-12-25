import {
  streets,
  parcel,
  boardSize,
  tiles,
  random,
  exits,
  walk,
  land,
  record,
  businesses,
  cost,
  upgrade,
} from "./city.js";
export const joinSeconds = 10,
  bidSeconds = 20;
const openingCash = 15000,
  openingBank = 12000;
export const goods = ["食品", "家具", "服装", "农产", "木材"];
const firms = ["麦穗食品", "青松家居", "海风制衣", "日光农场", "翠湾林场"];
export const factory = (type, n = 1) => ({
  type,
  name: firms[type] + (n > 1 ? "二厂" : ""),
  issued: 0,
  price: [480, 580, 520, 390, 410][type],
  profit: 0,
  scale: [98, 85, 100, 105, 78][type] * (n > 1 ? 0.45 : 1),
});
export const capacity = (f) => Math.round(f.scale * (1 + f.issued * 0.05));
export function market(g) {
  const supply = goods.map(() => 0),
    demand = [8, 4, 6, 32, 26];
  for (const st of g.streets) {
    const consumption = (st.pop * st.ec) / 12000;
    for (let k = 0; k < 3; k++)
      demand[k] += consumption * (k === st.type ? 0.56 : 0.24);
  }
  for (const t of g.board)
    if (t.price) {
      const product =
        t.big && t.lv > 0
          ? [0, 2, 1, 1, 0, 0, 2, 1, 0, 2][t.kind]
          : g.streets[t.street].type;
      demand[product] += 0.75 + t.lv * (t.big ? 4 : 2);
    }
  for (const f of g.firms) {
    const q = capacity(f);
    supply[f.type] += q;
    if (f.type === 1) demand[4] += q * 0.74;
    if (f.type === 0 || f.type === 2) demand[3] += q * 0.48;
  }
  return supply.map((s, i) => ({ s, d: Math.round(demand[i]) }));
}
export const held = (g, k) =>
  g.players.reduce((n, p) => n + (p.hold[k] || 0), 0);
export const worth = (g, p) =>
  p.cash +
  p.bank +
  p.art +
  (g.auctions[parcel(p.pos)]?.members.includes(p.id)
    ? g.board[parcel(p.pos)].price
    : 0) +
  g.board.reduce(
    (v, t) =>
      v + (t.owner === p.id ? t.price + (t.big ? t.lv * 700 : t.lv * 350) : 0),
    0,
  ) +
  g.firms.reduce((v, f, k) => v + f.price * (p.hold[k] || 0), 0);
export function game(names, limit = 40) {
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
  return {
    players,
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
}
export const reserve = (g, p) =>
  g.firms.reduce((v, f, k) => v + Math.max(0, p.orders[k] || 0) * f.price, 0);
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
  for (const [i, a] of Object.entries(g.auctions)) {
    if (a.phase === "join" && now >= a.end) {
      if (a.members.length === 1) {
        commitSale(g, i, a);
        continue;
      }
      a.phase = "bid";
      a.end += bidSeconds * 1000;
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
    p.route = walk(p, p.roll);
    p.travel = (p.travel || 0) + p.roll;
    if (p.travel >= 18) {
      p.travel -= 18;
      p.cash += 1200;
      record(g, p, "环游奖励 +1200");
    }
    land(g, p);
  } else if (op === "ready" && p.roll) p.ready = true;
  else if (op === "buy" && purchaseOpen(g, p, now) && p.cash >= t.price) {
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
    t.lv++;
    p.cash -= amount;
    p.managed = true;
    record(g, p, t.name + " 升至 " + t.lv + " 级 −" + amount);
  } else if (!Number.isSafeInteger(n)) return false;
  else if (
    op === "transfer" &&
    n &&
    (n < 0 || p.cash - locked(g, p) >= n) &&
    p.bank + n >= reserve(g, p)
  ) {
    p.bank += n;
    p.cash -= n;
  } else if (
    op === "order" &&
    Number.isInteger(k) &&
    g.firms[k] &&
    n >= -(p.hold[k] || 0) &&
    n <= 20 - held(g, k)
  ) {
    const delta = Math.max(0, n) - Math.max(0, p.orders[k] || 0);
    if (reserve(g, p) + delta * g.firms[k].price > p.bank) return false;
    p.orders[k] = n;
  } else return false;
  return true;
}
export function bot(g, p, now = Date.now()) {
  p.auto = true;
  const play = (op, n, k) => act(g, p, { round: g.round, op, n, k }, now);
  play("roll");
  const t = g.board[parcel(p.pos)];
  if (t.price && t.owner < 0 && p.cash < t.price && p.bank > 1000)
    play("transfer", -1000);
  if (t.price && t.owner < 0) play("buy", 0, random(businesses.length));
  if (t.owner === p.id) play("build");
  if (Math.random() < 0.52)
    play("order", 1 + random(2), random(g.firms.length));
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
      const { orders, notes, direction, report, receipts, ...shown } = p;
      return shown;
    }),
  };
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = random(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// One lot per buyer per pass. Recycled lots never trigger a second expansion.
export function trade(g, k, notes) {
  const f = g.firms[k];
  for (const p of g.players) {
    let n = p.orders[k];
    if (n < 0) {
      p.hold[k] += n;
      p.bank += Math.floor(-n * f.price * 0.95);
      notes[p.id].push(f.name + " 卖出 " + -n + " 份");
    }
  }
  let count = held(g, k),
    bought = g.players.map(() => 0);
  while (count < 20) {
    let buyers = g.players.filter((p) => p.orders[k] > bought[p.id]);
    if (!buyers.length) break;
    for (const p of shuffle(buyers)) {
      if (count >= 20) break;
      p.bank -= f.price;
      p.hold[k] = (p.hold[k] || 0) + 1;
      count++;
      bought[p.id]++;
    }
  }
  f.issued = Math.max(f.issued, count);
  for (const p of g.players)
    if (p.orders[k] > 0)
      notes[p.id].push(
        f.name + " 成交 " + bought[p.id] + "/" + p.orders[k] + " 份",
      );
}
export function settle(g) {
  if (g.over || Object.keys(g.auctions).length) return;
  const ps = g.players;
  for (const p of ps) if (!p.roll) act(g, p, { op: "roll", round: g.round });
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
  let m = market(g);
  for (const [k, f] of g.firms.entries()) {
    let { s, d } = m[f.type],
      ratio = Math.min(1.5, d / s);
    f.profit = Math.round(capacity(f) * (ratio * (9 + random(8)) - 6));
    let per = Math.max(0, Math.floor(f.profit / 20));
    for (const p of ps)
      if (p.hold[k] && per) {
        let div = p.hold[k] * per;
        p.bank += div;
        notes[p.id].push(f.name + " 分红 +" + div);
      }
    const oldScale = capacity(f);
    trade(g, k, notes);
    if (capacity(f) > oldScale)
      log.unshift(f.name + " 扩产 · " + oldScale + " → " + capacity(f));
    f.price = Math.max(
      100,
      Math.round(
        (f.price *
          (1 +
            Math.max(
              -0.1,
              Math.min(
                0.1,
                (ratio - 1) * 0.16 + (f.profit / capacity(f) - 6) * 0.006,
              ),
            ))) /
          5,
      ) * 5,
    );
  }
  if (g.round % 3 === 0) {
    const type = m.findIndex(
      ({ s, d }, i) =>
        d > s * 1.12 && g.firms.filter((f) => f.type === i).length === 1,
    );
    if (type >= 0 && Math.random() < 0.65) {
      let f = factory(type, 2);
      g.firms.push(f);
      log.unshift(f.name + " 宣布投产！");
    }
  }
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
  if (g.round === g.limit) g.over = true;
  else g.round++;
}
