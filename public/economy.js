import { post, receipt, proceeds, account } from "./ledger.js";
import {
  capacity,
  clamp,
  ratio as demandRatio,
  tuning,
  construction,
  commerce,
  inputs,
  growth,
  weekEnd,
  stages,
  liquidate,
} from "./industry.js";
export { capacity };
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
export function factory(type, n = 1, existing = []) {
  const list = profiles[type].filter(
    ([name]) => !existing.some((f) => f.name === name),
  );
  const [name, bio, trait] = list[random(list.length)];
  const size = n === 1 ? 1 : 0.45;
  const unit = Math.round([480, 580, 520, 390, 410][type] * size);
  const base = unit * tuning.priceScale;
  const initial = Math.round([98, 85, 100, 105, 78][type] * size);
  return {
    type,
    id: type,
    unit,
    baseline: initial,
    pressure: [],
    week: [],
    returns: [],
    stage: 0,
    losses: 0,
    dividend: 0,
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
const stocksOnly = (g) => g.stocks.map((f, i) => ["s" + i, f]);
export const assets = (g) => [
  ...g.firms.map((f) => [f.id, f]),
  ...stocksOnly(g),
];
export const held = (g, k) =>
  g.players.reduce((sum, p) => sum + (p.hold[k] || 0), 0);
export const reserve = (g, p) =>
  stocksOnly(g).reduce(
    (v, [k, f]) => v + Math.max(0, p.orders[k] || 0) * f.price,
    0,
  );
// Keep unaffected orders. Release whole shares only until the minimum is available.
export function bankNeed(g, p) {
  const gap = Math.max(0, -p.cash),
    need = Math.min(gap, p.bank),
    available = p.bank - reserve(g, p);
  let short = need - available;
  const cuts = [];
  const buys = stocksOnly(g)
    .filter(([k]) => p.orders[k] > 0)
    .sort(([a, f], [b, h]) => p.orders[b] * h.price - p.orders[a] * f.price);
  for (const [k, f] of buys) {
    if (short <= 0) break;
    const n = Math.min(p.orders[k], Math.ceil(short / f.price));
    cuts.push({ k, name: f.name, n });
    short -= n * f.price;
  }
  return { gap, need, available, cuts };
}
export function releaseBuys(g, p) {
  const { cuts } = bankNeed(g, p);
  for (const { k, n, name } of cuts) {
    p.orders[k] -= n;
    p.notes.push("取款周转 · 撤销 " + name + " 买入 " + n + " 份");
  }
  return !!cuts.length;
}
export function coverDebt(g, p) {
  if (p.cash >= 0 || !p.bank) return;
  releaseBuys(g, p);
  const amount = Math.min(-p.cash, p.bank);
  post(g, p, amount, -amount, "银行自动补欠", "转账");
  p.notes.push("自动取款补欠 " + amount);
}
export const factoryLimit = (passing) => (passing ? 2 : 4);
export function factoryQuota(g, p) {
  const limit = factoryLimit(!!p.remaining);
  const used = p.factoryUsed || 0;
  return { limit, used, free: limit - used };
}
// Only an actual visit or a successful trade advances the serial.
export function enterMarket(p) {
  p.factoryUsed = 0;
  p.factorySerial = (p.factorySerial || 0) + 1;
}
export const factoryQuote = (p, f) => ({
  price: f?.price,
  serial: p.factorySerial || 0,
});
export function factoryError(g, p, { k, n, price, serial, round }) {
  const f = g.firms.find((f) => f.id === k);
  if (!f || p.visit !== "market" || p.ready || g.over || round !== g.round)
    return "请在本次到访期间交易";
  if (price !== f.price || serial !== (p.factorySerial || 0))
    return "报价或交易状态已更新，请核对持股和余额";
  if (!Number.isSafeInteger(n) || !n) return "请选择整份买卖";
  const free = factoryQuota(g, p).free,
    left = 20 - held(g, k);
  if (Math.abs(n) > free) return "本次到访还可交易 " + free + " 份";
  if (n > left) return "可购份额已变化，当前仅余 " + left + " 份";
  if (-n > (p.hold[k] || 0)) return "当前可卖 " + (p.hold[k] || 0) + " 份";
  if (n * f.price > p.bank - reserve(g, p))
    return (
      "可用存款不足，最多买入 " +
      Math.floor((p.bank - reserve(g, p)) / f.price) +
      " 份"
    );
  return "";
}
function fill(g, p, k, f, want, n, notes) {
  const before = p.hold[k] || 0;
  const value = n < 0 ? proceeds(-n, f.price) : -n * f.price;
  if (n) {
    const inv = account(p, k);
    if (n < 0) {
      inv.returned += value;
      p.basis[k] = Math.round(((p.basis[k] || 0) * (before + n)) / before);
    } else {
      inv.paid -= value;
      p.basis[k] = (p.basis[k] || 0) - value;
    }
    p.hold[k] = before + n;
    post(
      g,
      p,
      0,
      value,
      f.name + " · " + (n < 0 ? "卖出 " : "买入 ") + Math.abs(n) + " 份",
      "投资",
    );
  }
  receipt(g, p, f, want, n, value);
  notes.push(
    f.name +
      (want < 0 ? " 卖出 " : " 买入 ") +
      Math.abs(n) +
      (want === n ? "" : "/" + want) +
      " 份",
  );
}
export function factoryTrade(g, p, a) {
  if (factoryError(g, p, a)) return false;
  const { k, n } = a,
    f = g.firms.find((f) => f.id === k);
  // Only a first fill can change today's opening ownership.
  (p.openingLots ??= {})[k] ??= p.hold[k] || 0;
  fill(g, p, k, f, n, n, p.notes);
  f.issued = Math.max(f.issued, held(g, k));
  p.factoryUsed = (p.factoryUsed || 0) + Math.abs(n);
  p.factorySerial = (p.factorySerial || 0) + 1;
  return true;
}
export function order(g, p, k, n) {
  const pair = stocksOnly(g).find(([key]) => key === k);
  if (
    !pair ||
    !Number.isSafeInteger(n) ||
    p.visit !== "stock" ||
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
      if (t.big && !t.lv) continue;
      if (tuning.enabled.construction) construction(g, t, demand);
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
  return supply.map((s, i) => {
    const e = g.imports[i];
    const active = e && g.round <= e.until && g.round >= e.start;
    return {
      s: s + (active ? e.s : 0),
      d: Math.round(demand[i]) + (active ? e.d : 0),
    };
  });
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    let j = random(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
// Securities alone use closing orders, one lot per buyer per pass.
export function trade(g, k, notes) {
  const f = stocksOnly(g).find(([id]) => id === k)?.[1];
  if (!f) return;
  for (const p of g.players)
    if (p.orders[k] < 0)
      fill(g, p, k, f, p.orders[k], p.orders[k], notes[p.id]);
  let count = held(g, k);
  const bought = g.players.map(() => 0);
  while (count < 20) {
    const buyers = g.players.filter((p) => p.orders[k] > bought[p.id]);
    if (!buyers.length) break;
    for (const p of shuffle(buyers)) {
      if (count >= 20) break;
      bought[p.id]++;
      count++;
    }
  }
  f.issued = Math.max(f.issued, count);
  for (const p of g.players)
    if (p.orders[k] > 0)
      fill(g, p, k, f, p.orders[k], bought[p.id], notes[p.id]);
}
function businessEvent(g, f) {
  if (!tuning.enabled.events) return { news: "", impact: 0 };
  let news = "",
    impact = 0;
  if (f.story) {
    const hit = random(2);
    news = f.story + (hit ? "卖断了货，临时加单！" : "遇冷，首批只好打折。");
    impact = hit ? tuning.launchImpact : -tuning.launchImpact;
    f.story = "";
  } else if (random(tuning.launchOdds) === 0) {
    f.story = ["海盐点心", "折叠书桌", "船票印花衫", "新品种草莓", "再生板材"][
      f.type
    ];
    news = "发布新品「" + f.story + "」，首批试销开始。";
  }
  if (g.round % tuning.week === 1) {
    if (f.incident && Math.random() < tuning.recovery) {
      f.incident = false;
      news += " 重组成功，生产线恢复。";
    } else if (!f.incident && Math.random() < tuning.accidentRate) {
      f.incident = true;
      news += " 设备故障，维修成本上升。";
    }
  }
  return { news, impact: impact - (f.incident ? tuning.repairCost : 0) };
}
// Use one snapshot for all producers. The next capacity never depends on subscriptions.
function operate(g, f, m, log) {
  const ratio = demandRatio(m[f.type]);
  const size = capacity(f) / f.initial;
  const swing = f.trait === "网红" ? tuning.swing.viral : tuning.swing.normal;
  let { news, impact } = businessEvent(g, f);
  if (news) f.headline = news;
  f.inputCost = tuning.enabled.materials ? inputs(f, m) : 0;
  const rate =
    tuning.baseRate +
    (ratio - 1) * (ratio < 1 ? tuning.surplusSlope : tuning.deficitSlope) +
    (Math.random() * 2 - 1) * swing +
    impact -
    f.inputCost;
  f.profit = Math.round(20 * f.unit * Math.pow(size, 0.65) * rate);
  f.week.push(f.profit);
  f.returns.push(f.profit / (20 * f.unit * size));
  if (f.returns.length > tuning.week * 3) f.returns.shift();
  growth(f, ratio, rate);
  if (f.trend) news += (f.trend > 0 ? " 扩产至 " : " 减产至 ") + capacity(f);
  f.news =
    news.trim() ||
    (f.incident
      ? "设备检修中"
      : rate <= 0
        ? "当日亏损"
        : ratio > 1.08
          ? "订单旺盛"
          : ratio < 0.89
            ? "库存积压"
            : "产销平稳");
  if (news) log.unshift(f.name + " · " + f.news);
}
function newEntrants(g, m, log) {
  for (const [i, { s, d }] of m.entries()) {
    const peers = g.firms.filter((f) => f.type === i);
    if (!peers.length) {
      if (g.round - g.vacant[i] < tuning.period || !d) continue;
    } else if (
      g.round % 3 ||
      peers.length > 1 ||
      d <= s * 1.16 ||
      peers[0].scale < peers[0].initial * 1.06 ||
      peers[0].trend <= 0 ||
      !random(2)
    )
      continue;
    const f = factory(i, peers.length + 1, g.firms);
    f.id = g.nextFirm++;
    g.firms.push(f);
    delete g.vacant[i];
    log.unshift(goods[i] + "出现商机，" + f.name + "宣布投产。");
    break;
  }
}
export function economy(g, log, notes) {
  const m = market(g);
  for (const p of g.players) p.dividendPaid = 0;
  if (tuning.enabled.commerce) commerce(g, m, goods, log);
  for (const f of g.firms) {
    const k = f.id;
    operate(g, f, m, log);
    const weekly = g.round % tuning.week === 0;
    const next = weekly ? weekEnd(f, g.round, log) : f.price;
    if (f.stage === 4) {
      liquidate(g, f, next, log, notes);
      continue;
    }
    if (weekly) {
      for (const p of g.players)
        if (p.openingLots?.[k] ?? p.hold[k]) {
          if (f.stage)
            (p.warnings ??= []).push(
              f.name + " · " + stages[f.stage] + "，暂停分红",
            );
          const div = f.dividend * (p.openingLots?.[k] ?? p.hold[k]);
          post(g, p, 0, div, f.name + " · 周分红", "投资");
          const inv = account(p, k);
          inv.dividends += div;
          inv.last = { day: g.round, amount: div };
          p.dividendPaid += div;
          notes[p.id].push(
            f.name +
              " · " +
              stages[f.stage] +
              " · 周分红 +" +
              div +
              " · 新价 " +
              next,
          );
        }
    }
    if (weekly) {
      const reports = (f.reports ??= []);
      reports.push({ day: g.round, price: next, div: f.dividend });
      if (reports.length > 8) reports.shift();
    }

    f.price = next;
  }
  for (const p of g.players) delete p.openingLots;
  newEntrants(g, m, log);
  for (const [i, f] of g.stocks.entries()) {
    trade(g, "s" + i, notes);
    const event = random(10) === 0;
    const correction = clamp(f.correction || 0, -10, 10);
    f.correction = f.pending || 0;
    f.pending = 0;
    const pct =
      correction +
      random(f.risk * 2 + 1) -
      f.risk +
      (event ? (random(2) ? 5 : -5) : 0);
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
    if (correction)
      f.news +=
        " · 卡片修正 " + (correction > 0 ? "+" : "") + correction + " 个百分点";
    const quotes = (f.quotes ??= []);
    quotes.push({
      day: g.round,
      price: f.price,
      news: event || correction ? f.news : "",
    });
    if (quotes.length > 90) quotes.shift();
    if (event || correction)
      log.unshift(f.name + " · " + f.news + "，报 " + f.price);
  }
}
