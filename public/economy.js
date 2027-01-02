import {
  post,
  receipt,
  proceeds,
  factorySellRate,
  account,
  stocksOnly,
  spendable,
} from "./ledger.js";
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
  ["港口银行", "海湾保险", "海湾医院", "道具商城"].map((name, i) => ({
    name,
    price: 1000,
    issued: 0,
    change: 0,
    risk: [4, 8, 5, 7][i],
    news: "挂牌上市",
  }));

export { spendable };
export const assets = (g) => [
  ...g.firms.map((f) => [f.id, f]),
  ...stocksOnly(g),
];
export const held = (g, k) =>
  g.players.reduce((sum, p) => sum + (p.hold[k] || 0), 0);
// Positive transfer means deposit. A visit never borrows from the opposite account.
export const needsCorrection = (p) =>
  (p.cash < 0 && p.bank > 0) || (p.bank < 0 && p.cash > 0);
export function bankNeed(g, p, lockedCash = 0) {
  const deposit = p.bank < 0;
  const gap =
    p.visit === "bank" && p.privateBank
      ? 0
      : Math.max(0, deposit ? -p.bank : -p.cash);
  const need = Math.min(
    gap,
    Math.max(0, deposit ? p.cash - lockedCash : p.bank),
  );
  const transfer = deposit ? need : -need;
  return {
    deposit,
    gap,
    need,
    transfer,
    available: spendable(g, p),
  };
}
export function coverDebt(g, p, lockedCash = 0) {
  const { transfer } = bankNeed(g, p, lockedCash);
  if (!transfer) return;

  const label = transfer > 0 ? "自动存入现金偿还银行欠款" : "自动取款补足现金";
  post(g, p, -transfer, transfer, label, "转账");
  p.notes.push(label + " " + Math.abs(transfer));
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
    return "这笔交易没有成交。请在经过或停在工厂交易所时买卖。";
  if (price !== f.price || serial !== (p.factorySerial || 0))
    return "这笔交易没有成交。请核对最新价格和余额后再确认。";
  if (!Number.isSafeInteger(n) || !n) return "请选择整份买卖";
  const free = factoryQuota(g, p).free,
    left = 20 - held(g, k);
  if (Math.abs(n) > free) return "本次到访还可交易 " + free + " 份";
  if (n > left) return "可购份额已变化，当前仅余 " + left + " 份";
  if (-n > (p.hold[k] || 0)) return "当前可卖 " + (p.hold[k] || 0) + " 份";
  if (n > 0 && n * f.price > spendable(g, p))
    return (
      "可用存款不足，最多买入 " + Math.floor(spendable(g, p) / f.price) + " 份"
    );
  return "";
}
// Fees use integer basis points, rounded up once per transaction.
export const stockRates = { exchange: 50, remote: 300 };
export const stockFeeText =
  "场外 " +
  stockRates.remote / 100 +
  "%，证券交易所内 " +
  stockRates.exchange / 100 +
  "%";
export const stockRate = (g, p) =>
  g.board[p.pos]?.office === "stock" ? stockRates.exchange : stockRates.remote;
export const stockQuote = (g, p, f) => ({
  price: f.price,
  serial: p.stockSerial || 0,
  rate: stockRate(g, p),
});
export function tradeValue(n, price, rate) {
  const gross = Math.abs(n) * price;
  const fee =
    rate == null
      ? n < 0
        ? gross - proceeds(-n, price)
        : 0
      : Math.ceil((gross * rate) / 10000);
  return { fee, value: -n * price - fee };
}
function fill(g, p, k, f, n, rate) {
  const before = p.hold[k] || 0;
  const { value, fee } = tradeValue(n, f.price, rate);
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
  receipt(g, p, f, n, value, fee, rate);
  if (n < 0 && p.serial?.stock === k && p.serial.day < g.round)
    p.serial.flag = true;
  const pct = (rate ?? (n < 0 ? factorySellRate : 0)) / 100;
  p.notes.push(
    `你${n < 0 ? "卖出" : "买入"}了 ${Math.abs(n)} 份${f.name}，${n < 0 ? "存款到账" : "从存款扣除"} ${Math.abs(value)} 元。${pct ? `手续费按 ${pct}% 计算，共 ${fee} 元。` : "这次免手续费。"}`,
  );
}
export function factoryTrade(g, p, a) {
  if (factoryError(g, p, a)) return false;
  const { k, n } = a,
    f = g.firms.find((f) => f.id === k);
  // Only a first fill can change today's opening ownership.
  (p.openingLots ??= {})[k] ??= p.hold[k] || 0;
  fill(g, p, k, f, n);
  f.issued = Math.max(f.issued, held(g, k));
  p.factoryUsed = (p.factoryUsed || 0) + Math.abs(n);
  p.factorySerial = (p.factorySerial || 0) + 1;
  return true;
}
function security(g, k) {
  return stocksOnly(g).find(([key]) => key === k)?.[1];
}
export function stockError(g, p, { k, n, price, rate, serial, round }) {
  const f = security(g, k);
  if (!f || p.ready || g.over || g.sale || round !== g.round)
    return "这笔交易没有成交。请在你能行动时再试。";
  if (
    price !== f.price ||
    rate !== stockRate(g, p) ||
    serial !== (p.stockSerial || 0)
  )
    return "价格、手续费或持股数量变了。请核对后重新确认。";
  if (!Number.isSafeInteger(n) || !n) return "请选择整份买卖";
  const left = 20 - held(g, k);
  if (n > left) return "可购份额已变化，当前仅余 " + left + " 份";
  if (-n > (p.hold[k] || 0)) return "当前可卖 " + (p.hold[k] || 0) + " 份";
  if (n > 0 && -tradeValue(n, price, rate).value > spendable(g, p))
    return "可用存款不足以支付股款和手续费";
  return "";
}
export function stockTrade(g, p, a) {
  if (stockError(g, p, a)) return false;
  const { k, n } = a,
    f = security(g, k);
  fill(g, p, k, f, n, stockRate(g, p));
  f.issued = Math.max(f.issued, held(g, k));
  p.stockSerial = (p.stockSerial || 0) + 1;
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
    news = "开始试卖「" + f.story + "」，明天就知道卖得怎么样了。";
  }
  if (g.round % tuning.week === 1) {
    if (f.incident && Math.random() < tuning.recovery) {
      f.incident = false;
      news += " 设备修好了，不用再付维修费了。";
    } else if (!f.incident && Math.random() < tuning.accidentRate) {
      f.incident = true;
      news += " 机器坏了，修好前每天都要多付维修费。";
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
    log.unshift(goods[i] + "出现商机，" + f.name + "开张了，今天开始生产。");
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
              `${f.name}目前处于“${stages[f.stage]}”阶段，这周不发分红。`,
            );
          const div = f.dividend * (p.openingLots?.[k] ?? p.hold[k]);
          post(g, p, 0, div, f.name + " · 周分红", "投资");
          const inv = account(p, k);
          inv.dividends += div;
          inv.last = { day: g.round, amount: div };
          p.dividendPaid += div;
          const shares = p.openingLots?.[k] ?? p.hold[k];
          notes[p.id].push(
            `${f.name}每份现价 ${next} 元。` +
              (div
                ? `你在今天开始时持有 ${shares} 份，本周分红 ${div} 元已存入银行。`
                : `本周分红为 0 元（${f.weekly.reason}）。`),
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
    const event = random(10) === 0;
    const correction = clamp(f.correction || 0, -10, 10);
    f.correction = f.pending || 0;
    f.pending = 0;
    const swing = random(f.risk * 2 + 1) - f.risk,
      newsChange = event ? (random(2) ? 5 : -5) : 0;
    const pct = correction + swing + newsChange;
    const old = f.price;
    f.price = clamp(Math.round((old * (100 + pct)) / 100), 100, 5000);
    f.change = f.price - old;
    f.news = event
      ? [
          ["没按时还贷的人多了", "新商圈开业，商户排队开户"],
          ["风暴将至，保险公司可能要多赔钱", "码头新开保险柜台，投保人数增加"],
          ["新院区推迟开门", "康复中心获捐设备"],
          ["货船晚点，几家店都断了货", "联名礼盒热销"],
        ][i][Number(newsChange > 0)] +
        (newsChange > 0 ? " +5" : " −5") +
        " 个百分点 · 收盘" +
        (f.change > 0 ? " +" : " ") +
        f.change +
        " 元"
      : "随市场波动";
    if (correction)
      f.news +=
        " · 红卡或黑卡影响 " +
        (correction > 0 ? "+" : "") +
        correction +
        " 个百分点";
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
