import { $, btn, esc, fmt, money, icon } from "./hud.js";
import { badge, purse, factoryScene } from "./finance-art.js";
import { proceeds } from "./ledger.js";
import {
  market,
  held,
  reserve,
  bankNeed,
  assets,
  factoryQuota,
  goods,
} from "./economy.js";
import { capacity, materials, tuning, stages } from "./industry.js";
import { rules } from "./visits.js";
import { locked } from "./game.js";
import { enabled } from "./motion.js";
import { coins } from "./feedback.js";

const M = money,
  signed = (x) => (x < 0 ? "−" : "+") + M(Math.abs(x));
const tone = (x) => (x > 0 ? "rise" : x < 0 ? "fall" : "flat");
const row = (k, v, c = "") =>
  `<div class="cashRow"><span>${k}</span><b class="${c}">${v}</b></div>`;
const metric = (k, v, c = "") =>
  `<div><small>${k}</small><b class="${c}">${v}</b></div>`;
const stats = (...items) => '<div class="metrics">' + items.join("") + "</div>";
const tabs = (key, list, current) =>
  `<div class="finTabs">${list.map(([id, label]) => btn(label, key + ":" + id, id === current ? "on" : "")).join("")}</div>`;
const hint = (t) => `<div class="finHint">${t}</div>`;
const nextWeek = (g) =>
  g.round + tuning.week - 1 - ((g.round - 1) % tuning.week);
const empty = (t) => `<div class="finEmpty">${t}</div>`;
let ui;
export function beginFinance(type, tab = "", focus = null) {
  ui = {
    type,
    key: focus,
    side: 1,
    count: 1,
    days: 30,
    filter: "全部",
    tab,
    heldOnly: false,
    raw: "",
    pending: false,
  };
}
export const financePage = (type) => ["bank", "market", "stock"].includes(type);
export const mandatory = (p) =>
  p.visit === "bank" && p.cash < 0 && p.bank > 0 && !p.ready;
function ledger(p) {
  const list = (p.ledger || []).filter(
    (x) =>
      ui.filter === "全部" ||
      (ui.filter === "现金" && x.cash) ||
      (ui.filter === "存款" && x.bank) ||
      x.group === ui.filter,
  );
  return (
    tabs(
      "filter",
      ["全部", "现金", "存款", "地产", "投资"].map((k) => [k, k]),
      ui.filter,
    ) +
    `<div class="entries"><div><span>日期</span><span>最近 100 笔 · 转账不计收入</span><span>现金变化</span><span>存款变化</span></div>${list.map((x) => `<div><small>第 ${x.day} 天</small><b>${esc(x.label)}</b>${[x.cash, x.bank].map((v) => `<span class="${v < 0 ? "out" : "in"}">${v ? signed(v) : "—"}</span>`).join("")}</div>`).join("") || empty("暂无对应流水")}</div>`
  );
}
function bankPreview(p) {
  const n = ui.side * Number(ui.raw),
    ok = Number.isSafeInteger(n) && Number(ui.raw) > 0 && Math.abs(n) <= ui.cap;
  return {
    ok,
    n,
    msg: ok
      ? "操作后　现金 " + M(p.cash - n) + "　·　存款 " + M(p.bank + n)
      : ui.raw
        ? "请输入可用范围内的正整数"
        : "本次最多可" + (ui.side === 1 ? "存入 " : "取出 ") + M(ui.cap),
  };
}
function banking(g, p, active) {
  const { gap, need, available, cuts } = bankNeed(g, p),
    cash = Math.max(0, p.cash - locked(g, p)),
    reserved = p.bank - available;
  const force = mandatory(p),
    day = nextWeek(g);
  if (force) {
    ui.tab = "move";
    ui.side = -1;
  }
  const tab = ui.tab || (active ? "move" : "interest");
  const nav = force
    ? ""
    : tabs(
        "ftab",
        [
          ...(active ? [["move", "存取款"]] : []),
          ["interest", "储蓄收益"],
          ["credit", p.loan ? "还款计划" : "贷款业务"],
          ["history", "资金流水"],
        ],
        tab,
      );
  const cards = `<div class="walletPair"><div><b>随身现金</b><strong>${M(p.cash)}</strong><small>可用 ${M(cash)}　竞价预留 ${fmt(locked(g, p))}</small>${purse(false)}</div>
 <div><b>银行存款</b><strong>${M(p.bank)}</strong><small>可用 ${M(available)}　委托预留 ${fmt(reserved)}</small>${purse(true)}</div></div>`;
  let body = "";
  if (tab === "history") body = ledger(p);
  else if (tab === "credit") {
    const loan = p.loan,
      due = loan?.due ?? g.round + rules.term;
    body = `<div class="contract"><h3>港口银行 · ${loan ? "还款计划" : "个人贷款合同"}</h3>
 ${stats(metric("借款金额", M(rules.loan)), metric("期限", rules.term + " 天"), metric("利息费用", M(rules.repayment - rules.loan)), metric("到期还款", M(rules.repayment)))}
 ${row("第 " + (due - rules.term) + " 天借款", "第 " + due + " 天自动扣现金")}
 ${loan ? `<progress value="${rules.term - due + g.round}" max="${rules.term}"></progress>` + row("还款倒计时", due === g.round ? "今日还款" : "还剩 " + (due - g.round) + " 天", due - g.round < 3 ? "out" : "") : active && !p.remaining ? btn("确认借款 " + M(rules.loan), "borrowNow", "ok full", ui.pending) : hint("准确停在银行才可申请贷款。")}</div>`;
  } else if (tab === "interest") {
    const done = tuning.week - 1 - (day - g.round);
    const estimate = Math.floor(
      (((p.daysBalance || 0) + p.bank * (tuning.week - done)) *
        tuning.bankRate) /
        tuning.week +
        (p.fraction || 0) +
        1e-8,
    );
    body =
      stats(
        metric("周利率", tuning.bankRate * 100 + "%"),
        metric(
          "本周已记日均",
          done ? M(Math.round((p.daysBalance || 0) / done)) : "待结算",
        ),
        metric("预计本周利息", signed(estimate), "in"),
        metric("累计利息", M(p.totalInterest || 0)),
      ) +
      `<div class="weekDots">${Array.from({ length: tuning.week }, (_, i) => `<span class="${i < done ? "past" : i === done ? "today" : ""}">第 ${day - tuning.week + i + 1} 天</span>`).join("")}</div>` +
      row(
        "第 " + day + " 天日末自动结息",
        "上周实收 " + signed(p.interest || 0),
      ) +
      hint(
        "按每日期末存款的平均值计息，零头结转，到账后自动复利。预计金额假定余下各日余额不变。",
      ) +
      row(
        "人身保险",
        p.cover >= g.round
          ? "保障至第 " + p.cover + " 天"
          : "未参保 · 停在海湾保险办理",
      );
  } else {
    const save = ui.side > 0;
    ui.cap = save ? cash : available;
    const act = save ? "存入" : "取出";
    const preset = (label, v) =>
      btn(
        label,
        "moveCash:" + ui.side * v,
        "",
        ui.pending || v <= 0 || v > ui.cap,
      );
    if (force)
      body = `<div class="finWarning"><b>请先取款补足现金</b>　现金缺口 ${M(gap)} · 可取 ${M(available)} · 需取 ${M(need)}
 ${cuts.length ? "<p>先释放预留存款。" + cuts.map((c) => "撤回 " + c.name + " " + c.n + " 份买单").join("、") + "，其余委托保留。</p>" + btn("确认释放必要买单", "releaseBuys", "gold", ui.pending) : preset("取出 " + M(need) + (need < gap ? " · 取完即可离开" : " · 补足现金"), need)}</div>`;
    else
      body =
        (active && p.cash < 0
          ? hint("仍欠现金 " + M(gap) + " · 已无可取存款，可离开银行。")
          : "") +
        tabs(
          "directionCash",
          [
            [1, "存入银行 →"],
            [-1, "← 取出现金"],
          ],
          ui.side,
        );
    const { ok, msg } = bankPreview(p);
    if (!cuts.length)
      body += `<div class="quickAmounts">${[500, 1000, 2000, 5000].map((n) => preset(fmt(n), n)).join("")}${preset("全部" + act, ui.cap)}</div>
 ${save ? '<div class="keep">保留随身现金 ' + [3000, 5000, 10000].map((n) => preset("留 " + fmt(n), Math.min(cash, p.cash - n))).join("") + "</div>" : ""}
 <div class="bankInput"><input id="amount12" type="number" min="1" max="${ui.cap}" step="1" placeholder="自定义金额" aria-label="自定义金额" value="${esc(ui.raw)}">${btn("确认" + act, "confirmCash", "ok", !ok || ui.pending)}</div>
 <div class="preview12">${msg}</div>`;
  }
  return (
    cards +
    nav +
    '<div class="bankBody finScroll">' +
    body +
    "</div>" +
    hint(
      (active ? "" : "到访银行可存取款　·　") +
        "周息 " +
        tuning.bankRate * 100 +
        "%　·　第 " +
        day +
        " 天结息　·　上周利息 " +
        signed(p.interest || 0),
    )
  );
}
function chart(rows, key, label, base = null, bars = false) {
  if (!rows.length)
    return empty(
      "等待首份" +
        (key === "div" || bars ? "周报" : "行情") +
        " · 暂无历史数据",
    );
  const values = rows.map((q) => q[key]),
    lo = Math.min(...values),
    hi = Math.max(...values);
  const upper = Math.max(hi, base ?? hi),
    lower = bars ? 0 : Math.min(lo, base ?? lo);
  const y = (v) =>
    upper === lower
      ? bars
        ? 119
        : 66
      : 119 - (99 * (v - lower)) / (upper - lower);
  const x = (i) =>
    rows.length === 1 ? 290 : 25 + (i * 530) / (rows.length - 1);
  const color = bars
    ? "#da8b31"
    : values.at(-1) > values[0]
      ? "#f86e68"
      : values.at(-1) < values[0]
        ? "#22c899"
        : "#5cacea";
  const points = values.map((v, i) => x(i) + "," + y(v)).join(" ");
  return `<div class="chart12 ${bars ? "bars" : ""}"><div><b>${label}</b> <span>低 ${fmt(lo)}　高 ${fmt(hi)}</span></div>
 <svg viewBox="0 0 580 144" preserveAspectRatio="none" stroke="none" fill="none" aria-label="${label}">
 ${[20, 53, 86, 119].map((v) => `<path d="M0 ${v}H580" stroke="currentColor" stroke-opacity=".16" stroke-dasharray="5 5"/>`).join("")}
 ${base != null ? `<path d="M0 ${y(base)}H580" stroke="#efb94c" stroke-dasharray="6 3"/><text x="4" y="${y(base) - 5}" fill="#d4992a" font-size="12">成本 ${fmt(Math.round(base))}</text>` : ""}
 ${bars ? "" : `<polygon points="${x(0)},119 ${points} ${x(rows.length - 1)},119" fill="${color}" opacity=".14"/><polyline points="${points}" stroke="${color}" stroke-width="3" />`}
 ${rows
   .map(
     (
       r,
       i,
     ) => `<g>${bars ? `<rect x="${x(i) - 16}" y="${y(r[key])}" width="32" height="${Math.max(1, 119 - y(r[key]))}" rx="4" fill="${color}"/><text x="${x(i)}" y="${y(r[key]) - 4}" text-anchor="middle" fill="currentColor" font-size="13">${r[key]}</text>` : `<circle cx="${x(i)}" cy="${y(r[key])}" r="${r.news || rows.length < 12 ? 4 : 1.3}" fill="${r.news ? "#ffc446" : color}"/>`}
 <rect class="hitChart" data-quote="第 ${r.day} 天 · ${M(r[key])} ${esc(r.news || "")}" x="${x(i) - 265 / Math.max(1, rows.length - 1)}" y="0" width="${530 / Math.max(1, rows.length - 1) + 0.3}" height="124" fill="transparent"/></g>`,
   )
   .join("")}
 <text x="0" y="140" fill="currentColor" font-size="12">第 ${rows[0].day} 天</text><text x="580" y="140" text-anchor="end" fill="currentColor" font-size="12">${rows.length > 1 ? "第 " + rows.at(-1).day + " 天" : ""}</text></svg><output hidden></output></div>`;
}
function holdings(p, k, f) {
  const n = p.hold[k] || 0,
    basis = p.basis[k] || 0,
    value = f.price * n,
    net = proceeds(n, f.price);
  const a = p.investments?.[k] || { paid: 0, returned: 0, dividends: 0 };
  const realized = a.returned - (a.paid - basis);
  return (
    stats(
      metric("持有 " + n + " 份", n * 5 + "%"),
      metric("持仓成本", M(basis)),
      metric("当前市值", M(value)),
      metric("浮动盈亏", signed(value - basis), tone(value - basis)),
    ) +
    row("累计投入 / 卖出实收", M(a.paid) + " / " + M(a.returned)) +
    row("已实现买卖盈亏", signed(realized), tone(realized)) +
    row("清仓预计到账", M(net) + "　含手续费 " + M(value - net)) +
    row("累计分红", M(a.dividends)) +
    row(
      "全部卖出后累计净收益",
      signed(net + a.returned + a.dividends - a.paid),
      tone(net + a.returned + a.dividends - a.paid),
    )
  );
}
function stockView(f, p, k) {
  const n = p.hold[k] || 0,
    basis = p.basis[k] || 0,
    last = f.price - f.change;
  return (
    `<div class="quoteHead"><div>${badge(k === "s0" ? 5 : 6)}<b>${f.name}</b> <small>${f.risk > 5 ? "活跃型" : "稳健型"}</small></div>
 <strong class="${tone(f.change)}">${M(f.price)} <small>${f.change > 0 ? "▲ +" : f.change < 0 ? "▼ " : "— "}${f.change}　${((100 * f.change) / last).toFixed(2)}%</small></strong></div>` +
    tabs(
      "days",
      [7, 30, 90].map((n) => [n, "近 " + n + " 天"]),
      ui.days,
    ) +
    chart(
      (f.quotes || []).slice(-ui.days),
      "price",
      "收盘价　·　金点为事件",
      n ? basis / n : null,
    ) +
    stats(
      metric("持仓均价", n ? M(Math.round(basis / n)) : "—"),
      metric("市值 · " + n * 5 + "%", M(n * f.price)),
      metric(
        "浮动收益率",
        basis ? (((n * f.price) / basis - 1) * 100).toFixed(2) + "%" : "—",
        tone(n * f.price - basis),
      ),
      metric(
        "清仓净盈亏",
        signed(proceeds(n, f.price) - basis),
        tone(proceeds(n, f.price) - basis),
      ),
    ) +
    hint(
      f.news +
        (f.correction
          ? " · 今日收盘修正 " +
            Math.max(-10, Math.min(10, f.correction)) +
            " 个百分点"
          : "") +
        "　·　仅计价差，不分红",
    )
  );
}

const state = (f, m) =>
  f.stage
    ? stages[f.stage]
    : f.trend > 0
      ? "扩产"
      : f.trend < 0
        ? "减产"
        : m.d > m.s * 1.08
          ? "紧缺"
          : m.s > m.d * 1.08
            ? "过剩"
            : "平稳";
function factoryView(g, f, p, k, marketData) {
  const m = marketData[f.type],
    { s, d } = m,
    raw = materials[f.type];
  const info = f.weekly,
    last = p.investments?.[k]?.last;
  const warning = f.stage
    ? `<div class="finWarning"><b>⚠ ${stages[f.stage]} · 暂停分红</b>　连续亏损 ${f.losses} 周，持续亏损最早第 ${Math.max(f.warned + tuning.warningDays, (info?.day || g.round) + (tuning.thresholds.at(-1) - f.losses) * tuning.week)} 天清算，仍可能恢复。
 <details><summary>查看清算规则</summary>连亏达 ${tuning.thresholds.at(-1)} 周且预警期满触发清算，撤销未成交委托。每份按初始价的 ${tuning.distress[4].map((v) => v * 100).join("～")}% 结算，免手续费。</details></div>`
    : "";
  if (ui.tab === "reports")
    return (
      warning +
      (info
        ? row(
            "第 " +
              info.day +
              " 天 · " +
              info.reason +
              " " +
              info.percent +
              "%",
            "日均利润 " + M(info.average),
          ) +
          hint(info.headline) +
          stats(
            metric("每份分红", M(f.dividend)),
            metric("本人实收", M(last?.day === info.day ? last.amount : 0)),
            metric("下次结算", "第 " + nextWeek(g) + " 天"),
          ) +
          `<div class="twin">${chart(f.reports, "div", "每份分红 · 8 周", null, true)}${chart(f.reports, "price", "份额估值 · 8 周")}</div>`
        : empty("首份周报将在第 " + nextWeek(g) + " 天结算后发布"))
    );
  const bar = (title, n) =>
    `<div class="supply"><span>${title}</span><i><i style="width:${(n / Math.max(d, s, 1)) * 100}%"></i></i><b>${fmt(n)}</b></div>`;
  return (
    `<div class="plantHero ${f.stage ? "slower" : ""}"><div><small>${goods[f.type]}　/　${f.trait}</small><h3>${f.name}</h3>${f.bio}<b>${f.stage ? stages[f.stage] : stages[0] + " · " + state(f, m)}</b></div>${factoryScene(f, m)}</div>` +
    warning +
    stats(
      metric("每份 5%", M(f.price)),
      metric("上周每份分红", info ? M(f.dividend) : "待结算"),
      metric("持有 " + (p.hold[k] || 0) + " 份", (p.hold[k] || 0) * 5 + "%"),
      metric("产能", capacity(f)),
    ) +
    `<div class="supplyBox"><div>${bar("需求", d)}${bar("供应", s)}</div><div><b>${d === s ? "供需平衡" : d > s ? "市场缺口 " + (d - s) : "供应结余 " + (s - d)}</b><small>${f.inputCost > 0 ? "原料偏贵，成本承压" : d > s ? "订单机会增加，利润仍有波动" : "供应充足，关注产品销路"}</small></div></div>` +
    hint(f.news) +
    `<details class="chain"><summary>上游与销路 · 上日利润 ${M(f.profit)}　基准规模 ${f.baseline.toFixed(1)}</summary>${raw != null ? goods[raw] + "供应 → " : ""}${f.name} → ${f.type === 3 ? "食品厂、制衣厂" : f.type === 4 ? "家具厂、建筑施工" : "居民消费与地产需求"}。供需为全市行业汇总。</details>`
  );
}
function orders(g, p) {
  const lines = assets(g)
    .filter(([k]) => p.orders[k])
    .map(([k, f]) => {
      const n = p.orders[k];
      return row(
        f.name + " · " + (n > 0 ? "买入 " : "卖出 ") + Math.abs(n) + " 份",
        n > 0
          ? "预留 " + M(n * f.price)
          : "预计到账 " + M(proceeds(-n, f.price)),
      );
    });
  const receipts = (p.fills || []).map((x) =>
    row(
      "第 " +
        x.day +
        " 天 · " +
        x.name +
        " " +
        (x.want > 0 ? "买" : "卖") +
        " " +
        Math.abs(x.filled) +
        "/" +
        Math.abs(x.want) +
        " 份",
      (x.reason ||
        (!x.filled ? "未成交" : x.want === x.filled ? "已成交" : "部分成交")) +
        " " +
        signed(x.amount),
    ),
  );
  return (
    "<h3>今日已提交 · 日末撮合</h3>" +
    (lines.join("") || hint("暂无委托")) +
    "<h3>成交回执</h3>" +
    (receipts.join("") || empty("暂无成交回执"))
  );
}
function ticket(g, p, k, f, stock) {
  const own = p.hold[k] || 0,
    order = p.orders[k] || 0,
    quota = stock ? null : factoryQuota(g, p);
  const free = 20 - held(g, k),
    avail = p.bank - reserve(g, p) + Math.max(0, order) * f.price;
  const sell = ui.side < 0,
    max = Math.min(
      quota ? quota.free + Math.abs(order) : 20,
      sell ? own : Math.min(free, Math.floor(avail / f.price)),
    );
  ui.max = max;
  const n = ui.count,
    net = proceeds(n, f.price),
    amount = n * f.price;
  const dots = quota
    ? `<span class="quota12">${p.remaining ? "途经" : "停留"} ${Array.from({ length: quota.limit }, (_, i) => (i < quota.used ? "●" : "○")).join(" ")}　余 ${quota.free} 份</span>`
    : "";
  const change = order !== 0;
  const state = change
    ? `<b>✓ 已委托${order > 0 ? "买入" : "卖出"} ${Math.abs(order)} 份</b> ${btn("撤单", "cancelOrder", "", ui.pending)}`
    : "每份 5% · 当前可购 " + free + " 份";
  return `<div class="ticket">
 <div class="ticker">${state}${dots}<small>日末撮合，份额不足可能部分成交</small></div>
 <div class="ticketControls">${tabs(
   "orderSide",
   [
     [1, "买入"],
     [-1, "卖出"],
   ],
   ui.side,
 )}
 ${btn("−", "step:-1", "", n <= 1)}<strong>${n} 份 · ${n * 5}%</strong>${btn("＋", "step:1", "", n >= max)}
 ${[1, 2].map((v) => btn(v + " 份", "units:" + v, "", v > max)).join("")}${btn("最大", "units:" + max, "", !max)}
 ${btn(change ? "确认修改" : sell ? "确认卖出" : "确认买入", "confirmOrder", sell ? "sell" : "ok", ui.pending || n < 1 || n > max || order === ui.side * n)}</div>
 <div class="ticker">${n > max ? "额度、持仓或资金不足，最多 " + max + " 份" : "持股 " + own * 5 + "% → " + (own + ui.side * n) * 5 + "%　" + (sell ? "预计到账 " + M(net) + "（扣 5% · " + M(amount - net) + "）" : "预留 " + M(amount)) + "　全额成交后可用存款 " + M(avail + (sell ? net : -amount))}</div></div>`;
}
function exchange(g, p, stock, active) {
  const list = stock ? g.stocks : g.firms,
    key = (f) => (stock ? "s" + list.indexOf(f) : f.id);
  const m = market(g),
    visible = list.filter(
      (f) => !ui.heldOnly || p.hold[key(f)] || p.orders[key(f)],
    );
  const f = visible.find((f) => key(f) === ui.key) || visible[0],
    k = f && key(f);
  if (ui.key !== k || ui.loaded !== k) {
    ui.loaded = ui.key = k;
    const placed = p.orders[k] || 0;
    ui.side = placed < 0 ? -1 : 1;
    ui.count = Math.abs(placed) || 1;
  }
  const total = list.reduce((n, q) => n + (p.hold[key(q)] || 0) * q.price, 0);
  const basis = list.reduce((n, q) => n + (p.basis[key(q)] || 0), 0);
  const nav = tabs(
    "ftab",
    [
      [stock ? "price" : "company", stock ? "行情走势" : "企业概况"],
      ...(!stock ? [["reports", "经营周报"]] : []),
      ["invest", "我的投资"],
      ["orders", "委托与回执"],
    ],
    ui.tab || (stock ? "price" : "company"),
  );
  const menu = visible
    .map((q) => {
      const id = key(q),
        chosen = k === id,
        delta = q.change;
      return btn(
        badge(stock ? 5 + list.indexOf(q) : q.type) +
          `<div><b>${q.stage ? "⚠ " : ""}${q.name}</b><span>${M(q.price)}</span></div><div><small>${p.orders[id] ? "已委托" : (p.hold[id] || 0) * 5 + "%"}</small><small class="${stock ? tone(delta) : q.stage ? "out" : ""}">${stock ? (delta > 0 ? "▲ +" : delta < 0 ? "▼ " : "— ") + delta : state(q, m[q.type])}</small></div>`,
        "pickFirm:" + list.indexOf(q),
        chosen ? "picked" : "",
      );
    })
    .join("");
  const details =
    ui.tab === "orders"
      ? orders(g, p)
      : !f
        ? empty("暂无企业，请切换至全部")
        : ui.tab === "invest"
          ? holdings(p, k, f)
          : stock
            ? stockView(f, p, k)
            : factoryView(g, f, p, k, m);
  return (
    stats(
      metric("可用存款", M(p.bank - reserve(g, p))),
      metric("委托预留", M(reserve(g, p))),
      metric("持仓市值", M(total)),
      stock
        ? metric("浮动盈亏", signed(total - basis), tone(total - basis))
        : metric("上周实收分红", signed(p.weeklyIncome?.dividend || 0)),
    ) +
    `<div class="exBody"><div class="finRail">${tabs(
      "heldOnly",
      [
        [0, "全部"],
        [1, "已投资"],
      ],
      Number(ui.heldOnly),
    )}<div class="railScroll">${menu || empty("暂无持仓")}</div></div>
 <div class="exMain">${nav}<div class="finScroll">${details}</div>
 ${active && f ? ticket(g, p, k, f, stock) : hint("仅供查看 · 经过或停在" + (stock ? "证券" : "工厂") + "交易所时可办理委托。每份 5%，卖出扣 5%。")}</div></div>`
  );
}
export function financePanel(g, p, off, footer, panel) {
  const type = ui.type,
    active = p.visit === type && !off;
  const bank = type === "bank",
    stock = type === "stock";
  const title = bank
    ? "港口银行"
    : stock
      ? "晴港证券交易所"
      : "晴港实业投资中心";
  const scroll = $("#dialog .finScroll")?.scrollTop || 0,
    rail = $("#dialog .railScroll")?.scrollTop || 0;
  const typing = document.activeElement?.id === "amount12";
  const chain = $("#dialog .chain")?.open;
  const content = bank ? banking(g, p, active) : exchange(g, p, stock, active);
  panel(
    icon(bank ? "bank" : stock ? "chart" : "factory") +
      title +
      "<small>" +
      (active ? (p.remaining ? "途经办理" : "停留办理") : "随时查阅") +
      "</small>",
    content +
      (active && !mandatory(p)
        ? '<div class="finFoot">' + footer(p, type) + "</div>"
        : ""),
    mandatory(p),
  );
  if ($("#dialog .finScroll")) $("#dialog .finScroll").scrollTop = scroll;
  if ($("#dialog .railScroll")) $("#dialog .railScroll").scrollTop = rail;
  if (typing) $("#amount12")?.focus({ preventScroll: true });
  if (chain && $(".chain")) $(".chain").open = true;
  if (ui.flash) {
    const { op, amount } = ui.flash;
    ui.flash = null;
    const cards = document.querySelectorAll(".walletPair>div");
    if (op === "transfer" && enabled("coins") && cards.length) {
      const mid = (el) => {
        const b = el.getBoundingClientRect();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      };
      coins(mid(cards[amount > 0 ? 0 : 1]), mid(cards[amount > 0 ? 1 : 0]));
    }
    const el =
      op === "order"
        ? $(".ticket")
        : op === "loan"
          ? $(".contract")
          : $(".walletPair");
    if (el) {
      const s = document.createElement("strong");
      s.className = "transactionTag";
      s.textContent =
        op === "loan"
          ? "已放款"
          : op === "order"
            ? amount
              ? "委托已提交"
              : "已撤单"
            : op === "releaseBuys"
              ? "已释放预留"
              : (amount > 0 ? "已存入 " : "已取出 ") + M(Math.abs(amount));
      el.append(s);
      setTimeout(() => s.remove(), 1400);
    }
  }
}
export function financeAck(op) {
  if (!ui?.pending) return;
  if (!op || ui.pending.op === op) {
    if (op) ui.flash = ui.pending;
    if (op === "transfer") ui.raw = "";
    ui.pending = null;
  }
}
export function financeClick(g, p, cmd, arg, action, refresh) {
  const n = Number(arg),
    list = ui.type === "stock" ? g.stocks : g.firms;
  function send(op, amount, key) {
    if (ui.pending) return;
    ui.pending = { op, amount };
    action(op, amount, key);
  }
  switch (cmd) {
    case "ftab":
      ui.tab = arg;
      break;
    case "filter":
      ui.filter = arg;
      break;
    case "days":
      ui.days = n;
      break;
    case "heldOnly":
      ui.heldOnly = !!n;
      break;
    case "pickFirm":
      ui.key = ui.type === "stock" ? "s" + n : list[n].id;
      if (ui.tab === "orders") ui.tab = "";
      break;
    case "directionCash":
      ui.side = n;
      break;
    case "moveCash":
      send("transfer", n);
      return true;
    case "confirmCash": {
      const preview = bankPreview(p);
      if (preview.ok) send("transfer", preview.n);
      return true;
    }
    case "borrowNow":
      send("loan");
      return true;
    case "releaseBuys":
      send("releaseBuys");
      return true;
    case "orderSide":
      ui.side = n;
      ui.count = 1;
      break;
    case "step":
      ui.count += n;
      break;
    case "units":
      ui.count = n;
      break;
    case "confirmOrder":
      if (ui.count <= ui.max) send("order", ui.side * ui.count, ui.key);
      return true;
    case "cancelOrder":
      send("order", 0, ui.key);
      return true;
    default:
      return false;
  }
  if (
    ["ftab", "pickFirm", "heldOnly", "filter"].includes(cmd) &&
    $(".finScroll")
  )
    $(".finScroll").scrollTop = 0;
  refresh();
  return true;
}
export function bindFinance(dlg, player) {
  dlg.addEventListener("input", (e) => {
    if (e.target.id !== "amount12") return;
    ui.raw = e.target.value;
    const { ok, msg } = bankPreview(player());
    $(".preview12").textContent = msg;
    $('[data-cmd="confirmCash"]').disabled = !ok || !!ui.pending;
  });
  dlg.addEventListener("pointerover", (e) => {
    if (!e.target.matches(".hitChart")) return;
    const out = e.target.closest(".chart12").querySelector("output");
    out.textContent = e.target.dataset.quote;
    out.hidden = false;
  });
  dlg.addEventListener("pointerout", (e) => {
    if (e.target.matches(".hitChart"))
      e.target.closest(".chart12").querySelector("output").hidden = true;
  });
}
