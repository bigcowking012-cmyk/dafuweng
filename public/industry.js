import { post, receipt } from "./ledger.js";
// Independently switchable rules, evaluated against the same market snapshot.
export const tuning = {
  enabled: {
    construction: true,
    commerce: true,
    materials: true,
    events: true,
    baseline: true,
    distress: true,
  },
  launchOdds: 18,
  launchImpact: 0.018,

  priceScale: 4,
  week: 7,
  period: 28,
  bankRate: 0.003,
  payouts: [
    [0.2, 40, "预留备货款"],
    [0.8, 70, "常规派息"],
    [1, 100, "特别派息"],
  ],
  purchaseDays: 7,
  shortageDays: 14,
  tradeDays: 14,
  importFraction: 0.32,
  exportFraction: 0.22,
  shortage: 1.12,
  materialCost: 0.026,
  accidentRate: 0.012,
  recovery: 0.13,
  bands: [
    [0.4, -0.15],
    [0.6, -0.1],
    [0.8, -0.05],
    [1, 0],
    [1.5, 0.1],
    [2, 0.15],
    [3, 0.2],
  ],
  limits: [0.5, 2],
  capacity: [0.4, 3],
  baseRate: 0.034,
  deficitSlope: 0.036,
  surplusSlope: 0.085,
  repairCost: 0.048,
  procurement: { housing: [5, 3], business: [16, 9] },
  pressureSteps: [
    [1.3, 0.02],
    [1.08, 0.01],
    [0.92, 0],
    [0.7, -0.01],
    [0, -0.02],
  ],
  swing: { normal: 0.013, viral: 0.025 },
  thresholds: [2, 4, 6, 8],
  warningDays: 42,
  distress: [
    [0.7, 1.35],
    [0.6, 0.85],
    [0.4, 0.6],
    [0.2, 0.4],
    [0.1, 0.2],
  ],
};
export const stages = [
  "正常经营",
  "经营困难",
  "财务危机",
  "濒临破产",
  "破产清算",
];
export const clamp = (v, l, h) => Math.min(h, Math.max(l, v));
export const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
export const capacity = (f) => Math.round(f.scale);
export const ratio = ({ s, d }) => clamp(d / Math.max(1, s), 0, 1.65);

export function interest(g, p) {
  p.daysBalance = (p.daysBalance || 0) + p.bank;
  if (g.round % tuning.week) return;
  const due =
    (p.daysBalance * tuning.bankRate) / tuning.week + (p.fraction || 0);
  p.interest = Math.floor(due + 1e-8);
  p.fraction = due - p.interest;
  p.daysBalance = 0;
  post(g, p, 0, p.interest, "港口银行 · 周利息", "利息");
  p.totalInterest = (p.totalInterest || 0) + p.interest;
  p.notes.push("港口银行 · 本周利息 +" + p.interest);
}
export function construction(g, t, demand) {
  if (!t.lv || g.round - t.built >= tuning.purchaseDays || !t.built) return;
  const [furniture, wood] = t.big
    ? tuning.procurement.business
    : tuning.procurement.housing;
  demand[1] += furniture;
  demand[4] += wood;
}
export function commerce(g, m, goods, log) {
  for (const [i, { s, d }] of m.entries()) {
    const e = (g.imports[i] ??= { short: 0, until: 0 });
    if (g.round <= e.until) continue;
    e.short = d > tuning.shortage * s ? e.short + 1 : 0;
    const inbound = e.short >= tuning.shortageDays || !s;
    const exportOrder =
      !inbound && s > d * 1.12 && g.round % 7 === 0 && Math.random() < 0.3;
    if (!inbound && !exportOrder) continue;
    e.short = 0;
    e.start = g.round + 1;
    e.until = g.round + tuning.tradeDays;
    e.s = inbound ? Math.round(d * (s ? tuning.importFraction : 0.8)) : 0;
    e.d = inbound ? 0 : Math.round(s * tuning.exportFraction);
    log.unshift(
      goods[i] +
        (inbound ? "外地来货 · 供应 +" + e.s : "收到外地订单 · 需求 +" + e.d) +
        "，明起至第 " +
        e.until +
        " 天",
    );
  }
}
export const materials = [3, 4, 3];
export function inputs(f, m) {
  const k = materials[f.type];
  if (k == null) return 0;
  return Math.max(0, ratio(m[k]) - 1) * tuning.materialCost;
}
export function growth(f, balance, rate) {
  const prev = capacity(f);
  if (tuning.enabled.baseline) f.pressure.push(balance);
  if (f.pressure.length >= tuning.period) {
    const v = mean(f.pressure);
    const delta = tuning.pressureSteps.find(([floor]) => v >= floor)[1];
    f.baseline = clamp(
      f.baseline * (1 + delta),
      ...tuning.limits.map((x) => x * f.initial),
    );
    f.pressure = [];
  }
  f.history.push(
    balance > 1.08 && rate > 0.029
      ? 1
      : balance < 0.89 && rate < 0.029
        ? -1
        : 0,
  );
  if (f.history.length > 3) f.history.shift();
  const score = f.history.reduce((a, b) => a + b, 0);
  const step =
    f.history.length === 3 && Math.abs(score) >= 2
      ? Math.sign(score) * 0.03
      : 0;
  f.scale = clamp(
    f.scale * (1 + step),
    ...tuning.capacity.map((x) => x * f.baseline),
  );
  f.trend = capacity(f) - prev;
}
function premium(x) {
  const a = tuning.bands;
  if (x <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) {
    const [prev, v] = a[i - 1],
      [next, w] = a[i];
    if (x <= next) return v + ((w - v) * (x - prev)) / (next - prev);
  }
  return a.at(-1)[1];
}
export function quote(f) {
  const performance = clamp(
    (mean(f.returns) / tuning.baseRate - 1) * 0.2,
    -0.15,
    0.15,
  );
  const [low, high] = tuning.distress[f.stage];
  const fraction = f.stage
    ? (low + high) / 2 + (performance * (high - low)) / 0.3
    : 1 + premium(capacity(f) / f.initial) + performance;
  return clamp(
    Math.round(fraction * f.base),
    Math.ceil(low * f.base),
    Math.floor(high * f.base),
  );
}
export function assess(f, day, profit) {
  if (profit < 0) f.losses++;
  else f.losses = 0;
  if (profit > 0 && f.stage) f.stage--;
  const level = tuning.thresholds.filter((w) => f.losses >= w).length;
  if (!f.stage && level) f.warned = day;
  f.stage = Math.max(f.stage, level);
  if (f.stage === 4 && day - f.warned < tuning.warningDays) f.stage = 3;
  if (!f.stage) f.warned = null;
}
export function weekEnd(f, day, log) {
  const avg = mean(f.week);
  const before = f.stage;
  if (tuning.enabled.distress) assess(f, day, avg);
  const eligible = !f.stage && avg > 0;
  const draw = eligible ? Math.random() : 0;
  const [, percent, reason] = eligible
    ? tuning.payouts.find(([upper]) => draw < upper)
    : [0, 0, f.stage ? "经营危机，暂停分红" : "本周未盈利"];
  f.dividend = Math.floor((Math.max(0, avg) * percent) / 2000);
  f.weekly = {
    percent,
    reason,
    day,
    average: Math.round(avg),
    days: f.week.length,
    headline: f.headline || f.news,
  };
  f.headline = "";
  f.week = [];
  if (f.stage || before)
    log.unshift(
      f.name +
        " · " +
        stages[f.stage] +
        (before > f.stage
          ? "，经营好转"
          : f.stage === 4
            ? "，停止交易"
            : "，暂停分红"),
    );
  return quote(f);
}
export function liquidate(g, f, payout, log, notes) {
  for (const p of g.players) {
    if (p.orders[f.id]) {
      notes[p.id].push(f.name + " 清算，委托撤销");
      receipt(g, p, f, p.orders[f.id], 0, 0, "企业清算");
    }
    const lots = p.hold[f.id] || 0;
    if (lots) {
      (p.warnings ??= []).push(f.name + " · 破产清算补偿 +" + lots * payout);
      post(g, p, 0, lots * payout, f.name + " · 清算补偿", "投资");
      delete p.basis[f.id];
      notes[p.id].push(
        f.name + " 清算 " + lots + " 份，补偿入账 +" + lots * payout,
      );
    }
    delete p.investments?.[f.id];
    delete p.orders[f.id];
    delete p.hold[f.id];
  }
  g.firms = g.firms.filter((x) => x !== f);
  if (!g.firms.some((x) => x.type === f.type)) g.vacant[f.type] = g.round;
  log.unshift(f.name + " 破产，免手续费清算 · 每份 " + payout);
}
