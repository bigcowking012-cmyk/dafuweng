// Clockwise from the lower left. Street: [name, trait, initial population, economic index, product].
export const streets = [
  ["渔人码头", "海味集市", 4200, 100, 0],
  ["灯塔路", "旅游旺地", 3400, 120, 1],
  ["云帆街", "商业繁荣", 5000, 110, 2],
  ["棕榈湾", "度假胜地", 3200, 130, 1],
  ["学园路", "人口密集", 6100, 85, 0],
  ["星光大道", "购物天堂", 4800, 120, 2],
];
export const tiles = [
  ["起点", "start"],
  ["渔具店", 850, 0],
  ["海鲜铺", 1050, 0],
  ["机遇", "card"],
  ["灯塔旅店", 1450, 1],
  ["港口银行", "bank"],
  ["面包房", 950, 1],
  ["帆船社", 1250, 1],
  ["咖啡馆", 1100, 2],
  ["机遇", "card"],
  ["唱片行", 1350, 2],
  ["花店", 1000, 2],
  ["电影院", 1650, 2],
  ["度假公园", "park"],
  ["海景酒店", 1850, 3],
  ["冰淇淋店", 900, 3],
  ["机遇", "card"],
  ["冲浪店", 1200, 3],
  ["幸运奖池", "gift"],
  ["书店", 950, 4],
  ["甜品店", 1050, 4],
  ["便利店", 1200, 4],
  ["机遇", "card"],
  ["珠宝店", 1700, 5],
  ["餐厅", 1500, 5],
  ["百货大楼", 1950, 5],
];
export const goods = ["食品", "家具", "服装", "农产", "木材"];
const firms = ["麦穗食品", "青松家居", "海风制衣", "日光农场", "翠湾林场"];
export const rent = (t) => Math.round(t.price * (0.35 + 0.24 * (t.lv - 1)));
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
    const consumption = (st.pop * st.ec) / 10000;
    for (let k = 0; k < 3; k++)
      demand[k] += consumption * (k === st.type ? 0.56 : 0.24);
  }
  for (const t of g.board)
    if (t.price) demand[g.streets[t.street].type] += 3 + t.lv * 5;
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
  g.board.reduce(
    (v, t) => v + (t.owner === p.id ? t.price + (t.lv - 1) * 500 : 0),
    0,
  ) +
  g.firms.reduce((v, f, k) => v + f.price * (p.hold[k] || 0), 0);
export function game(names, limit = 20) {
  const board = tiles.map(([name, base, street]) => ({
    name,
    street,
    base,
    price: street == null ? 0 : base,
    owner: -1,
    lv: 0,
  }));
  const players = names.map((name, id) => ({
    id,
    name,
    pos: 0,
    cash: 6500,
    bank: 4500,
    hold: {},
    roll: 0,
    ready: false,
    orders: {},
    bid: 0,
  }));
  return {
    players,
    board,
    streets: streets.map(([name, trait, pop, ec, type]) => ({
      name,
      trait,
      pop,
      ec,
      type,
    })),
    firms: goods.map((_, k) => factory(k)),
    round: 1,
    limit,
    log: ["晴港市开市，五家工厂开放认购。", "经过起点领 1,200，按净资产排名。"],
    over: false,
  };
}
export const reserve = (g, p) =>
  g.firms.reduce((v, f, k) => v + Math.max(0, p.orders[k] || 0) * f.price, 0);
export const due = (g, p) => {
  let t = g.board[p.pos];
  return p.roll && t.owner >= 0 && t.owner !== p.id ? rent(t) : 0;
};
export const upgrade = (t) => t.lv > 0 && t.lv < 3;
const random = (n) => Math.floor(Math.random() * n);
export function act(g, p, a) {
  if (!p || g.over || p.ready || a.round !== g.round) return false;
  const { op, n, k } = a;
  if (op === "roll" && !p.roll) {
    p.roll = 1 + random(6);
    p.pos = (p.pos + p.roll) % tiles.length;
  } else if (op === "ready" && p.roll) p.ready = true;
  else if (!Number.isSafeInteger(n)) return false;
  else if (op === "bid" && p.roll) {
    const t = g.board[p.pos];
    if (
      n !== 0 &&
      !(
        t.price &&
        n <= p.cash &&
        ((t.owner === -1 && n >= t.price) ||
          (t.owner === p.id && upgrade(t) && n === 500))
      )
    )
      return false;
    p.bid = n;
  } else if (
    op === "transfer" &&
    n &&
    (n < 0 || p.cash - p.bid - due(g, p) >= n) &&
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
export function bot(g, p) {
  const play = (op, n, k) => act(g, p, { round: g.round, op, n, k });
  play("roll");
  let t = g.board[p.pos];
  if (t.price && !p.bid)
    play("bid", t.owner < 0 ? t.price + random(4) * 100 : 500);
  if (Math.random() < 0.62)
    play("order", 1 + random(2), random(g.firms.length));
  play("ready");
}
export function view(g, id) {
  return {
    ...g,
    players: g.players.map((p, i) => {
      if (i === id) return p;
      const { bid, orders, ...shown } = p;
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
  if (g.over) return;
  const ps = g.players,
    log = [],
    notes = ps.map(() => []),
    before = ps.map((p) => worth(g, p));
  for (const p of ps) {
    if (!p.roll) act(g, p, { op: "roll", round: g.round });
    let t = g.board[p.pos],
      income = 0;
    if (p.pos < p.roll) {
      p.cash += 1200;
      notes[p.id].push("经过起点 +1200");
    }
    if (due(g, p)) {
      const cost = rent(t);
      p.cash -= cost;
      ps[t.owner].cash += cost;
      notes[p.id].push(t.name + " 付租 −" + cost);
      notes[t.owner].push(t.name + " 收租 +" + cost);
      log.push(p.name + " 向 " + ps[t.owner].name + " 付租 " + cost);
    }
    if (!t.price && t.base !== "start") {
      let title = t.name;
      if (t.base === "card")
        [title, income] = [
          ["旅游旺季", 650],
          ["维修开支", -350],
          ["丰收红包", 900],
          ["采购开支", -200],
          ["市政奖励", 400],
        ][random(5)];
      else income = { park: 450, bank: 500, gift: 800 }[t.base];
      p.cash += income;
      notes[p.id].push(title + " " + (income >= 0 ? "+" : "") + income);
      log.push(
        p.name + " · " + title + " " + (income >= 0 ? "+" : "") + income,
      );
    }
  }
  for (const [i, t] of g.board.entries()) {
    const bids = shuffle(ps.filter((p) => p.pos === i && p.bid)).sort(
      (a, b) => b.bid - a.bid,
    );
    if (!bids.length) continue;
    let p = bids[0],
      cost = bids.length === 1 && t.owner < 0 ? t.price : p.bid;
    p.cash -= cost;
    t.owner = p.id;
    t.lv++;
    let message = (t.lv === 1 ? "买下" : "升级") + t.name + " −" + cost;
    notes[p.id].push(message);
    log.push(p.name + " " + message);
    for (const loser of bids.slice(1))
      notes[loser.id].push(t.name + " 竞价未中 · 未扣款");
  }
  // Update the six streets from their opening baselines, not compounded prices.
  for (const [i, s] of g.streets.entries()) {
    const lv = g.board.reduce((sum, t) => sum + (t.street === i ? t.lv : 0), 0);
    s.pop = streets[i][2] + lv * 230;
    s.ec = streets[i][3] + lv * 3 + random(9) - 4;
  }
  for (const t of g.board)
    if (t.price) {
      const s = g.streets[t.street],
        base = streets[t.street];
      t.price =
        Math.round(
          (t.base *
            (1 + 0.4 * (s.pop / base[2] - 1) + 0.4 * (s.ec / base[3] - 1))) /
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
    p.delta = worth(g, p) - before[p.id];
    p.roll = 0;
    p.orders = {};
    p.bid = 0;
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
