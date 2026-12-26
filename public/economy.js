import { random } from "./city.js";

export const goods = ["食品", "家具", "服装", "农产", "木材"];
const profiles = [
  [
    ["麦穗食品", "清晨的面包车从老码头出发。", "老字号"],
    ["阿婆糕点", "一家卖海盐酥的家庭作坊。", "稳健"],
    ["极速方便面", "研发部正在试做汽水味拉面。", "网红"],
  ],
  [
    ["青松家居", "老木匠用船板做出了第一张餐桌。", "老字号"],
    ["云杉工坊", "海边的小户型都爱用它的折叠床。", "网红"],
  ],
  [
    ["海风制衣", "从给水手缝制服起家。", "老字号"],
    ["浪花服饰", "毕业生在码头办起了时装秀。", "网红"],
  ],
  [
    ["日光农场", "温室在雨季也能收获番茄。", "稳健"],
    ["青丘农场", "游客可以亲手摘下第一篮草莓。", "网红"],
  ],
  [
    ["翠湾林场", "三代护林人照看着港湾北坡。", "老字号"],
    ["松涛林场", "机械采伐队刚刚进驻西山。", "稳健"],
  ],
];
export const capacity = (f) => Math.round(f.scale);
const clamp = (x, min, max) => Math.max(min, Math.min(x, max));
export function factory(type, n = 1, existing = []) {
  const list = profiles[type].filter(
    ([name]) => !existing.some((f) => f.name === name),
  );
  const [name, bio, trait] = list[random(list.length)];
  const size = n === 1 ? 1 : 0.45;
  const base = Math.round([480, 580, 520, 390, 410][type] * size);
  const initial = Math.round([98, 85, 100, 105, 78][type] * size);
  return {
    type,
    name,
    bio,
    trait,
    initial,
    base,
    scale: initial,
    price: base,
    issued: 0,
    profit: 0,
    trend: 0,
    history: [],
    story: "",
    news: "新厂开业，开始接单。",
  };
}
export const stocks = () =>
  ["港口银行", "海湾保险"].map((name, i) => ({
    name,
    price: 1000,
    issued: 0,
    change: 0,
    risk: i ? 8 : 4,
    news: "挂牌上市",
  }));
export const assets = (g) => [
  ...g.firms.map((f, i) => [i, f]),
  ...g.stocks.map((f, i) => ["s" + i, f]),
];
export const held = (g, k) =>
  g.players.reduce((sum, p) => sum + (p.hold[k] || 0), 0);
export const reserve = (g, p) =>
  assets(g).reduce(
    (v, [k, f]) => v + Math.max(0, p.orders[k] || 0) * f.price,
    0,
  );
export function order(g, p, k, n) {
  const pair = assets(g).find(([key]) => key === k);
  if (
    !pair ||
    p.visit !== (typeof k === "string" ? "stock" : "market") ||
    n < -(p.hold[k] || 0) ||
    n > 20 - held(g, k)
  )
    return false;
  const delta = Math.max(0, n) - Math.max(0, p.orders[k] || 0);
  if (reserve(g, p) + delta * pair[1].price > p.bank) return false;
  p.orders[k] = n;
  return true;
}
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
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = random(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// One lot per buyer per pass. Recycled lots never trigger a second expansion.
export function trade(g, k, notes) {
  const f = assets(g).find(([key]) => key === k)[1];
  for (const p of g.players) {
    let n = p.orders[k];
    if (n < 0) {
      if (typeof k === "string") {
        const old = p.hold[k];
        p.basis[k] = Math.round((p.basis[k] * (old + n)) / old);
      }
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
      if (typeof k === "string") p.basis[k] = (p.basis[k] || 0) + f.price;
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
// Use one snapshot for all producers. The next capacity never depends on subscriptions.
function operate(g, f, { s, d }, log) {
  const ratio = clamp(d / s, 0, 1.65);
  const size = capacity(f) / f.initial;
  const swing = f.trait === "网红" ? 0.025 : 0.013;
  let news = "",
    impact = 0;
  if (f.story) {
    const hit = random(2);
    news = f.story + (hit ? "卖断了货，临时加单！" : "遇冷，首批只好打折。");
    impact = hit ? 0.018 : -0.018;
    f.story = "";
  } else if (random(18) === 0) {
    f.story = ["海盐点心", "折叠书桌", "船票印花衫", "新品种草莓", "再生板材"][
      f.type
    ];
    news = "发布新品「" + f.story + "」，首批试销开始。";
  }
  const rate =
    0.034 + (ratio - 1) * 0.036 + (Math.random() * 2 - 1) * swing + impact;
  f.profit = Math.round(20 * f.base * Math.pow(size, 0.65) * rate);
  f.history.push(
    ratio > 1.08 && rate > 0.029 ? 1 : ratio < 0.89 && rate < 0.029 ? -1 : 0,
  );
  if (f.history.length > 3) f.history.shift();
  const score = f.history.reduce((a, b) => a + b, 0);
  const old = capacity(f);
  const step =
    f.history.length === 3 && Math.abs(score) >= 2
      ? Math.sign(score) * 0.03
      : 0;
  f.scale = clamp(f.scale * (1 + step), f.initial * 0.4, f.initial * 3);
  f.trend = capacity(f) - old;
  if (f.trend) news += (f.trend > 0 ? " 扩产至 " : " 减产至 ") + capacity(f);
  f.news =
    news.trim() ||
    (rate <= 0
      ? "亏损，暂停分红"
      : ratio > 1.08
        ? "订单旺盛"
        : ratio < 0.89
          ? "库存积压"
          : "产销平稳");
  if (news) log.unshift(f.name + " · " + f.news);
  return Math.max(0, Math.floor(f.profit / 20));
}
export function economy(g, log, notes) {
  const m = market(g);
  for (const [k, f] of g.firms.entries()) {
    const per = operate(g, f, m[f.type], log);
    for (const p of g.players)
      if (p.hold[k] && per) {
        const div = per * p.hold[k];
        p.bank += div;
        notes[p.id].push(f.name + " 分红 +" + div);
      }
    trade(g, k, notes);
    const target =
      f.base *
      Math.pow(capacity(f) / f.initial, 0.65) *
      clamp(0.75 + (per / f.price) * 6, 0.65, 1.4);
    f.price = Math.max(1, Math.round(0.75 * f.price + 0.25 * target));
  }
  if (g.round % 3 === 0) {
    const type = m.findIndex(
      ({ s, d }, i) =>
        d > s * 1.16 &&
        g.firms.filter((f) => f.type === i).length === 1 &&
        g.firms[i].scale >= g.firms[i].initial * 1.06 &&
        g.firms[i].trend > 0,
    );
    if (type >= 0 && random(2)) {
      const f = factory(type, 2, g.firms);
      g.firms.push(f);
      log.unshift(goods[type] + "持续短缺，" + f.name + "宣布投产。");
    }
  }
  for (const [i, f] of g.stocks.entries()) {
    trade(g, "s" + i, notes);
    const event = random(10) === 0;
    const pct =
      random(f.risk * 2 + 1) - f.risk + (event ? (random(2) ? 5 : -5) : 0);
    const old = f.price;
    f.price = clamp(Math.round((old * (100 + pct)) / 100), 100, 5000);
    f.change = f.price - old;
    f.news = event
      ? i
        ? pct > 0
          ? "安全季带动投保意愿"
          : "风暴预警引发理赔担忧"
        : pct > 0
          ? "新商圈带来开户潮"
          : "市场担忧贷款逾期"
      : "随市场波动";
    if (event) log.unshift(f.name + " · " + f.news + "，报 " + f.price);
  }
}
