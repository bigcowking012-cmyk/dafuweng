import { factorySellRate } from "./ledger.js";
import { insuranceStatus } from "./insurance.js";
import { cards } from "./deck.js";
import { colors } from "./art.js";
import { $, btn, esc, fmt, money, icon } from "./hud.js";
import { badge, purse, factoryScene, sea } from "./finance-art.js";

import {
  market,
  held,
  stockQuote,
  stockRates,
  stockRate,
  tradeValue,
  bankNeed,
  needsCorrection,
  spendable,
  factoryQuota,
  factoryQuote,
  goods,
} from "./economy.js";
import { capacity, materials, tuning, stages } from "./industry.js";
import {
  bankQuote,
  interest,
  earlyPrice,
  terms,
  loanLimit,
} from "./banking.js";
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
const feeLabel = (rate, fee) =>
  rate ? "手续费 " + rate / 100 + "% · " + M(fee) : "免手续费（0%）";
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
    draft: 0,
    detail: !!tab,
    drafts: {},
    days: 30,
    filter: "全部",
    tab,
    heldOnly: false,

    pending: false,
  };
}
export const financePage = (type) => ["bank", "market", "stock"].includes(type);
export const mandatory = (p, g) =>
  p.visit === "bank" &&
  needsCorrection(p) &&
  !p.ready &&
  bankNeed(g, p, locked(g, p)).need > 0;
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
const sign = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + fmt(Math.abs(n));
function slider(stock = false) {
  return `<div class="slide13">${btn(stock ? "清仓" : "← 全部取出", "edge:-1")}<div class="track13"><div class="rail13"><i></i></div><input type="range" min="-1000" max="1000" value="0" aria-label="${stock ? "买卖份数" : "取出或存入金额"}"></div>${btn(stock ? "最大买入" : "全部存入 →", "edge:1")}</div>`;
}
// Keep the same DOM nodes while dragging, holding a button or typing.
function change(value, typing = false) {
  if (!ui.paint || ui.pending) return;
  const { lo, hi } = ui;

  ui.invalid =
    typing && (!Number.isSafeInteger(value) || value < lo || value > hi);
  ui.draft = ui.invalid ? 0 : Math.max(lo, Math.min(hi, value));
  paint(typing);
}
function paint(typing = false) {
  if (!ui.paint) return;
  const { lo, hi, draft: n } = ui;
  const ratio = n
    ? Math.max(-1, Math.min(1, n / ((n < 0 ? -lo : hi) || 1)))
    : 0;
  const range = $(".track13 input");
  if (range) {
    range.value = Math.round(ratio * 1000);
    range.setAttribute(
      "aria-valuetext",
      sign(n) + (ui.type === "bank" ? " 元" : " 份"),
    );
    $(".rail13 i").style.cssText =
      "left:" +
      (50 + Math.min(0, ratio * 50)) +
      "%;width:" +
      Math.abs(ratio * 50) +
      "%;background:" +
      (ui.type === "bank"
        ? n < 0
          ? "#db8026"
          : "#007969"
        : n < 0
          ? "#00836d"
          : "#d1402e");
  }
  for (const [a, cap] of [
    [-1, lo],
    [1, hi],
  ]) {
    const el = $('[data-cmd="edge:' + a + '"]');
    if (el) el.disabled = !cap;
  }
  ui.paint(n, typing);
}
function banking(g, p, active) {
  const b = active ? p.privateBank : null,
    name = b?.name || "中立银行";
  const limit = bankQuote(p, locked(g, p)),
    available = active ? limit.withdrawMax : Math.max(0, p.bank);
  const { gap, need, transfer, deposit } = bankNeed(g, p, locked(g, p)),
    cash = active ? limit.depositMax : Math.max(0, p.cash - locked(g, p));
  const force = mandatory(p, g),
    day = nextWeek(g);
  const tab = force ? "move" : ui.tab || (active ? "move" : "interest");
  const nav =
    '<div class="bankNav">' +
    [
      ["move", "cash", "存取款"],
      ["interest", "chart", "储蓄收益"],
      ["credit", p.loan ? "clock" : "bank", p.loan ? "还款计划" : "贷款业务"],
      ["history", "book", "资金流水"],
    ]
      .map(([id, ico, label]) => {
        const lock = id === "credit" && !p.loan && (!active || p.remaining);
        const why =
          force && id !== "move"
            ? "请先用另一个账户里的钱补足欠款"
            : lock
              ? "只有正好停在银行，才能贷款"
              : id === "move" && !active
                ? "到访银行可存取款"
                : "";
        return `<button title="${why}" data-cmd="ftab:${id}" class="${id === tab ? "chosen" : ""}" ${why ? "disabled" : ""}>${icon(lock ? "lock" : ico)}${label}</button>`;
      })
      .join("") +
    "</div>";
  const slip = p.rentSlip;
  const receipt =
    slip?.atBank && slip.day === g.round && active
      ? `<div class="bankSlip">${g.board[slip.site].name} → ${esc(g.players[slip.owner].name)} · ${slip.amount ? "实付 " + M(slip.amount) : "免付"}　<small>本地 ${slip.parts[0][1]} + 同街半租 ${slip.total - slip.parts[0][1]} ${slip.card ? slip.card + " −" + (slip.total - slip.amount) : ""} · 付后现金 ${M(slip.after)}</small></div>`
      : "";
  const cards =
    receipt +
    `<div class="walletPair"><div><b>随身现金</b><strong>${M(p.cash)}</strong><small>可用 ${M(cash)}${locked(g, p) ? "　竞价预留 " + fmt(locked(g, p)) : ""}</small>${purse(false)}</div>
 <div><b>银行存款</b><strong>${M(p.bank)}</strong><small>可取 ${M(available)}</small>${purse(true)}</div><span class="flow13">⇄</span></div>`;

  let body = "";
  if (tab === "history") body = ledger(p);
  else if (tab === "credit") {
    const l = p.loan,
      max = loanLimit(p),
      amount = l?.principal ?? Math.min(max, ui.principal || 3000),
      term = l?.term ?? ui.term ?? 7,
      fee = l?.interest ?? interest(amount, term),
      due = l?.due ?? g.round + term;
    const early = l && earlyPrice(g, l),
      short = early > Math.max(0, p.cash - locked(g, p));
    body = `<div class="contract"><h3>${l?.name || name} · ${l ? "还款计划" : "个人贷款"}</h3>
 ${
   !l
     ? '<div class="loanOpts">' +
       btn("−1000", "principal:" + (amount - 1000), "", amount <= 1000) +
       btn("+1000", "principal:" + (amount + 1000), "", amount >= max) +
       btn("最高 " + M(max), "principal:" + max) +
       "</div>" +
       tabs(
         "term",
         terms.map((d) => [d, d + " 天 · " + (d / 7) * 2 + "%"]),
         term,
       )
     : ""
 }
 ${stats(metric(l ? "借款本金" : "现金到账", M(amount)), metric("期限", term + " 天"), metric("合同利息", M(fee)), metric("到期还款", M(l?.amount ?? amount + fee)))}
 ${row("每 7 天利息 2%", "第 " + due + " 天自动扣现金")}
 ${l ? row("今天提前还清", M(early)) + (active ? btn(short ? "可用现金不足" : "提前还清 " + M(early), "repayNow", "ok full", ui.pending || short) : hint("到访任意银行可提前还清")) : active && !p.remaining ? btn("确认借款 " + M(amount), "borrowNow:" + amount, "ok full", ui.pending) : hint("只有正好停在银行，才能申请贷款。")}
 ${hint("提前还款按实际天数计息，至少算 1 天。" + ((l ? l.owner : b?.owner) != null ? "实收利息的一半归出借时的业主。" : ""))}</div>`;
  } else if (tab === "interest") {
    const done = tuning.week - 1 - (day - g.round);
    const estimate = Math.floor(
      (((p.daysBalance || 0) + Math.max(0, p.bank) * (tuning.week - done)) *
        tuning.bankRate) /
        tuning.week +
        (p.fraction || 0) +
        1e-8,
    );
    body =
      stats(
        metric("周利率", tuning.bankRate * 100 + "%"),
        metric(
          "本周日均存款",
          done ? M(Math.round((p.daysBalance || 0) / done)) : "待结算",
        ),
        metric("预计本周利息", signed(estimate), "in"),
        metric("累计利息", M(p.totalInterest || 0)),
      ) +
      `<div class="weekDots">${Array.from({ length: tuning.week }, (_, i) => `<span class="${i < done ? "past" : i === done ? "today" : ""}">第 ${day - tuning.week + i + 1} 天</span>`).join("")}</div>` +
      row(
        "第 " + day + " 天结束时发利息",
        "上周实收 " + signed(p.interest || 0),
      ) +
      hint(
        "按每天结束时的存款取平均，欠款按 0 算。利息不足 1 元的部分留到下周，已到账的利息也能生息。预计利息假设本周余下几天的余额不变。",
      ) +
      row(
        "人身保险",
        p.cover >= g.round
          ? insuranceStatus(g.round, p.cover)
          : "未投保 · 停在海湾保险或使用人身保单即可投保",
      );
  } else {
    const tip = force
      ? `<div class="finWarning"><b>${deposit ? "存款已透支，请先存钱" : "现金不够，请先取钱"}</b>　缺口 ${M(gap)} · 最低 ${M(need)}　${btn(deposit ? "一键存入" : "一键取出", "coverCash", "gold", ui.pending || !need)}<br>按最低额办理后　现金 ${M(p.cash - transfer)}　存款 ${M(p.bank + transfer)}</div>`
      : p.cash < 0 || p.bank < 0
        ? hint("剩下的欠款可以以后再还，现在可以离开银行")
        : "";
    body = tip;
    ui.lo = -available;
    ui.hi = cash;
    body += `<div class="amount13"><b></b><input id="amount12" type="text" autocomplete="off" aria-label="存入填正数，取出填负数" title="存入填正数，取出填负数"><span>元</span></div>
 ${slider()}<div class="quick13">${[-5000, -1000, -500, 0, 500, 1000, 5000].map((n) => btn(n ? sign(n) : "归零", n ? "step:" + n : "units:0", n < 0 ? "minus" : n ? "plus" : "")).join("")}</div>
 <div id="actualFee"></div>
 ${btn("请选择存取金额", "confirmCash", "ok commit13", true)}`;
    ui.paint = (n, typing) => {
      const valid = n && n >= ui.lo && n <= ui.hi && !ui.invalid,
        val = valid ? n : 0;
      const input = $("#amount12");
      if (!typing) input.value = String(val > 0 ? "+" + val : val);
      input.style.color = val < 0 ? "#a94412" : "#00645b";
      $(".amount13 b").textContent = ui.invalid
        ? "金额超出范围"
        : val < 0
          ? "取出现金"
          : val
            ? "存入银行"
            : "左取右存";
      $(".flow13").textContent = val < 0 ? "←" : val ? "→" : "⇄";
      const quote = bankQuote(p, locked(g, p), val);
      $("#actualFee").textContent = ui.invalid
        ? "最多可存 " + M(cash) + "，可取 " + M(available)
        : b
          ? "手续费 " + M(quote.fee) + " · 单次本金上限 " + M(limit.cap)
          : "";
      document.querySelectorAll(".walletPair>div").forEach((el, i) => {
        const before = i ? p.bank : p.cash,
          delta = (i ? quote.bank : quote.cash) - before;
        el.querySelector("strong").textContent = M(before + delta);
        el.querySelector("small").textContent = delta
          ? "原有 " + fmt(before) + "　" + sign(delta)
          : i
            ? "可取 " + M(available)
            : "可用 " +
              M(cash) +
              (locked(g, p) ? "　竞价预留 " + fmt(locked(g, p)) : "");
      });
      const ok = $(".commit13");
      const leaving = !n && !ui.invalid && !force;
      ok.classList.toggle("leave15", leaving);
      ok.disabled = (!valid && !leaving) || !!ui.pending;
      ok.classList.toggle("take", val < 0);
      ok.textContent = leaving
        ? "不存取，离开银行"
        : valid
          ? (val < 0 ? "确认取出 " : "确认存入 ") +
            M(Math.abs(val)) +
            (force && Math.abs(val) < need ? "" : " 并离开")
          : "请选择存取金额";
    };
  }
  return (
    nav +
    (b
      ? `<div class="privateSign" style="border-left:8px solid ${colors[g.players[b.owner].role]}">私人银行 · 业主 ${esc(g.players[b.owner].name)} · ${p.id === b.owner ? "自家存取免费" : "存取手续费 2.5% 归业主"}</div>`
      : "") +
    cards +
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
function holdings(p, k, f, rate) {
  const n = p.hold[k] || 0,
    basis = p.basis[k] || 0,
    value = f.price * n,
    net = tradeValue(-n, f.price, rate).value;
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
    row("全部卖出预计到账", M(net) + "　已扣手续费 " + M(value - net)) +
    row("累计分红", M(a.dividends)) +
    row(
      "全部卖出后累计净收益",
      signed(net + a.returned + a.dividends - a.paid),
      tone(net + a.returned + a.dividends - a.paid),
    )
  );
}
function stockView(f, p, k, rate) {
  const n = p.hold[k] || 0,
    basis = p.basis[k] || 0,
    last = f.price - f.change;
  return (
    `<div class="quoteHead"><div>${badge(5 + Number(k.slice(1)))}<b>${f.name}</b> <small>${f.risk > 5 ? "活跃型" : "稳健型"}</small></div>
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
        signed(tradeValue(-n, f.price, rate).value - basis),
        tone(tradeValue(-n, f.price, rate).value - basis),
      ),
    ) +
    hint(
      f.news +
        (f.correction
          ? " · 今天收盘时涨跌幅调整 " +
            Math.max(-10, Math.min(10, f.correction)) +
            " 个百分点"
          : "") +
        "　·　股票不分红，收益来自买卖差价",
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
    ? `<div class="finWarning"><b>⚠ ${stages[f.stage]} · 暂停分红</b>　连续亏损 ${f.losses} 周，如果继续亏损，最早第 ${Math.max(f.warned + tuning.warningDays, (info?.day || g.round) + (tuning.thresholds.at(-1) - f.losses) * tuning.week)} 天倒闭。扭亏后仍有机会恢复。
 <details><summary>查看清算规则</summary>连续亏损满 ${tuning.thresholds.at(-1)} 周且预警期已过，工厂就会倒闭。到时你还持有的份额，每份按初始价的 ${tuning.distress[4].map((v) => v * 100).join("～")}% 结算，免手续费。</details></div>`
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
            metric("你收到的分红", M(last?.day === info.day ? last.amount : 0)),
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
    `<div class="supplyBox"><div>${bar("需求", d)}${bar("供应", s)}</div><div><b>${d === s ? "供需平衡" : d > s ? "市场缺口 " + (d - s) : "供应结余 " + (s - d)}</b><small>${f.inputCost > 0 ? "原料涨价了，生产同样多的货要花更多钱。" : d > s ? "买家要的货比市场能供应的多，工厂也可能因成本太高而亏钱。" : "市场上的货够卖，工厂赚多少还要看销量和成本。"}</small></div></div>` +
    hint(f.news) +
    `<details class="chain"><summary>原料和买家 · 昨日利润 ${M(f.profit)}　基准规模 ${f.baseline.toFixed(1)}</summary>${raw != null ? goods[raw] + "供应 → " : ""}${f.name} → ${f.type === 3 ? "食品厂、制衣厂" : f.type === 4 ? "家具厂、建筑施工" : "居民消费与地产需求"}。图中比较的是全市对这类产品的需求和供应。</details>`
  );
}
function receipts(p, stock) {
  const rows = (p.fills || [])
    .filter((x) => x.stock === stock)
    .map((x) =>
      row(
        "第 " +
          x.day +
          " 天 · " +
          x.name +
          (x.filled > 0 ? " 买入 " : " 卖出 ") +
          Math.abs(x.filled) +
          " 份",
        signed(x.amount) + (" · " + feeLabel(x.rate, x.fee)),
      ),
    );
  return "<h3>成交回执</h3>" + (rows.join("") || empty("暂无成交回执"));
}
function spark(f, key) {
  const quotes = (f.quotes || []).slice(-30).map((r) => r.price);
  if (quotes.length < 2) return badge(5 + Number(key.slice(1)));
  const low = Math.min(...quotes),
    span = Math.max(...quotes) - low;
  const points = quotes
    .map((v, i) =>
      [
        (i * 300) / (quotes.length - 1),
        span ? 64 - (56 * (v - low)) / span : 36,
      ].join(","),
    )
    .join(" ");
  return `<svg class="spark13" viewBox="-2 0 304 74"><path d="M0 10H300M0 36H300M0 62H300" stroke="white" opacity=".25" stroke-dasharray="5 4"/><polyline points="${points}" stroke="${quotes.at(-1) >= quotes[0] ? "#ff987d" : "#43dea4"}" fill="none" stroke-width="3"/></svg>`;
}
function ticket(g, p, k, f, stock, m) {
  const own = p.hold[k] || 0,
    rate = stock ? stockRate(g, p) : undefined,
    quota = stock ? null : factoryQuota(g, p);
  const free = 20 - held(g, k),
    avail = spendable(g, p),
    cap = quota?.free ?? 20;
  ui.lo = -Math.min(cap, own);
  ui.hi = Math.min(cap, free, Math.floor(avail / f.price));
  while (ui.hi > 0 && -tradeValue(ui.hi, f.price, rate).value > avail) ui.hi--;
  ui.quote = stock ? stockQuote(g, p, f) : factoryQuote(p, f);
  const summary = stock
    ? "今日 " +
      sign(f.change) +
      " 元　·　" +
      ((f.quotes || []).length
        ? "近 " + Math.min(30, f.quotes.length) + " 日行情"
        : "等待首日收盘")
    : stages[f.stage] +
      "　·　" +
      (f.stage
        ? "暂停分红"
        : "产能 " + capacity(f) + "　" + state(f, m[f.type]));
  ui.paint = (n) => {
    const invalid = n < ui.lo || n > ui.hi;
    const sell = n < 0,
      abs = Math.abs(n),
      after = own + n,
      { value, fee } = tradeValue(n, f.price, rate),
      net = Math.abs(value);
    const status = sell ? "卖出" : "买入";
    const dec = $('[data-cmd="step:-1"]'),
      inc = $('[data-cmd="step:1"]');
    dec.disabled = n <= ui.lo || !!ui.pending;
    inc.disabled = n >= ui.hi || !!ui.pending;
    dec.title = !cap
      ? "这次能交易的份数已用完"
      : !own
        ? "没有可卖股份"
        : "减少一份";
    inc.title = !cap
      ? "这次能交易的份数已用完"
      : !free
        ? "市场已售罄"
        : avail < -tradeValue(1, f.price, rate).value
          ? "可用存款不足"
          : "增加一份";
    $(".qty13").innerHTML =
      `<strong>${sign(n)} 份</strong>${n ? status + abs * 5 + "%" : "每份 5%"}`;
    $(".qty13").style.color = n ? (sell ? "#007862" : "#c43822") : "#254961";
    $(".after13").innerHTML =
      `预计持股<strong>${invalid ? "—" : after * 5 + "%"}</strong>${invalid ? "请调整" : after + " 份"}`;
    $(".lots13").innerHTML = Array.from({ length: 20 }, (_, i) => {
      const mode =
        i >= own + free
          ? "other"
          : i < Math.min(after, own)
            ? "mine"
            : i < Math.max(after, own)
              ? sell
                ? "sell13"
                : "buy13"
              : "free";
      return `<i class="${mode}" title="第 ${i + 1} 份 · ${{ other: "其他玩家", mine: "本人持有", sell13: "预计卖出", buy13: "预计买入", free: "市场可购" }[mode]}"></i>`;
    }).join("");
    if (quota)
      $(".quota13").innerHTML =
        (p.remaining ? "途经" : "停留") +
        "额度" +
        Array.from(
          { length: quota.limit },
          (_, i) =>
            `<span class="${i < quota.used ? "used" : i < quota.used + abs ? "plan" : ""}">5% ${i < quota.used ? "已用" : i < quota.used + abs ? "预览" : "可用"}</span>`,
        ).join("") +
        "<b>当前余 " +
        quota.free +
        (abs && !invalid ? " → 成交后余 " + (quota.free - abs) : "") +
        " 份</b>";
    const leaving = n === 0;
    const availableAfter = Math.max(0, p.bank + value);
    const impact = $(".impact13");
    impact.classList.toggle("sale15", sell);
    impact.innerHTML = invalid
      ? "当前最多买 " + ui.hi + " 份、卖 " + -ui.lo + " 份，请调整"
      : `<span>${sell ? "净到账" : "本次花费"}<b>${M(net)}</b>${!leaving ? "<small>" + feeLabel(rate ?? (sell ? factorySellRate : 0), fee) + "</small>" : ""}</span><span>${leaving ? "当前可用" : "剩余可用存款"}<b>${M(availableAfter)}</b></span>`;
    const ok = $(".commit13");
    ok.disabled = invalid || !!ui.pending;
    ok.classList.toggle("buy", n > 0);
    ok.classList.toggle("leave15", leaving);
    ok.textContent = invalid
      ? "请调整数量"
      : ui.pending
        ? "等待确认"
        : leaving
          ? stock && p.visit !== "stock"
            ? "不买卖，关闭交易窗口"
            : "不买卖，离开交易所"
          : "确认" + status + " " + abs * 5 + "% · " + abs + " 份";
  };
  return `<div class="ticket">
 <div class="brief13"><div><b>${f.name}　${M(f.price)} / 份</b><span>${summary}</span></div>${stock ? spark(f, k) : factoryScene(f, m[f.type])}${btn("查看详情 ›", "more13", "more13")}</div>
 <div class="line13"><span>市场可购 <b>${free} 份</b>　持股 <b>${own} 份</b></span><span>确认即成交 · 不可撤销</span></div>
 <div class="actions13"><div>当前持股<strong>${own * 5}%</strong>${own} 份</div>${btn("<b>−</b>卖出", "step:-1", "ok")}<div class="qty13"></div>${btn("<b>＋</b>买入", "step:1", "ok buy")}<div class="after13"></div></div>
 <div class="lots13"></div><div class="legend13"><span>金色 · 已持有</span> <span>条纹 · 本次调整</span> <span>深灰 · 其他玩家</span> <span>浅灰 · 可购买</span></div>
 ${stock ? slider(true) : '<div class="quota13"></div>'}
 <div class="shortcut13">${stock ? btn("卖出一半", "units:" + -Math.floor(own / 2)) : btn("最多卖出", "edge:-1")}${btn("归零", "units:0")}${stock ? btn("用半数存款买", "units:" + Math.floor((avail * 10000) / (2 * f.price * (10000 + rate)))) : btn("最多买入", "edge:1")}</div>
 <div class="orderTotal"><div class="impact13"></div>${btn("选择份数", "confirmOrder", "ok commit13", true)}</div></div>`;
}

function exchange(g, p, stock, active) {
  const list = stock ? g.stocks : g.firms,
    key = (f) => (stock ? "s" + list.indexOf(f) : f.id);
  const rate = stock ? stockRate(g, p) : undefined,
    m = stock ? null : market(g),
    visible = list.filter((f) => !ui.heldOnly || p.hold[key(f)]);
  const f = visible.find((f) => key(f) === ui.key) || visible[0],
    k = f && key(f);
  if (ui.key !== k || ui.loaded !== k) {
    if (ui.loaded != null) ui.drafts[ui.loaded] = ui.draft;
    ui.loaded = ui.key = k;
    ui.draft = ui.drafts[k] ?? 0;
  }
  const total = list.reduce((n, q) => n + (p.hold[key(q)] || 0) * q.price, 0);
  const basis = list.reduce((n, q) => n + (p.basis[key(q)] || 0), 0);
  const nav = tabs(
    "ftab",
    [
      [stock ? "price" : "company", stock ? "行情走势" : "企业概况"],
      ...(!stock ? [["reports", "经营周报"]] : []),
      ["invest", "我的投资"],
      ["receipts", "成交回执"],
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
          `<div><b>${q.stage ? "⚠ " : ""}${q.name}</b><span>${M(q.price)}</span></div><div><small>${(p.hold[id] || 0) * 5 + "%"}</small><small class="${stock ? tone(delta) : q.stage ? "out" : ""}">${stock ? (delta > 0 ? "▲ +" : delta < 0 ? "▼ " : "— ") + delta : state(q, m[q.type])}</small></div>`,
        "pickFirm:" + list.indexOf(q),
        chosen ? "picked" : "",
      );
    })
    .join("");
  const details =
    active && !ui.detail
      ? ""
      : ui.tab === "receipts"
        ? receipts(p, stock)
        : !f
          ? empty("暂无企业，请切换至全部")
          : ui.tab === "invest"
            ? holdings(p, k, f, rate)
            : stock
              ? stockView(f, p, k, rate)
              : factoryView(g, f, p, k, m);
  return (
    stats(
      metric("可用存款", M(spendable(g, p))),
      stock
        ? metric(
            rate === stockRates.exchange ? "场内手续费" : "场外手续费",
            rate / 100 + "%",
          )
        : metric("卖出手续费", factorySellRate / 100 + "%"),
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
    )}<select class="firmChoice" aria-label="${stock ? "切换股票" : "切换工厂"}" ${f ? "" : "disabled"}>${
      visible
        .map(
          (q) =>
            `<option value="${list.indexOf(q)}" ${q === f ? "selected" : ""}>${q.stage ? "⚠ " : ""}${esc(q.name)} · ${M(q.price)}</option>`,
        )
        .join("") || "<option>暂无持仓</option>"
    }</select><div class="railScroll">${menu || empty("暂无持仓")}</div></div>
 <div class="exMain">${active && f && !ui.detail ? '<div class="finScroll">' + ticket(g, p, k, f, stock, m) + "</div>" : (active && ui.detail ? btn("‹ 返回交易 · 保留草稿", "less13", "ok back13") : "") + nav + '<div class="finScroll">' + details + "</div>" + (active ? "" : hint(stock ? "当前仅供查看 · 行动时可随时交易" : `到工厂交易所才能买卖。每份占 5%，卖出收 ${factorySellRate / 100}% 手续费。`))}</div></div>`
  );
}
export function dismissDetails() {
  if (!$("#dialog .back13")) return false;
  ui.detail = false;
  return true;
}
export function financePanel(g, p, off, panel) {
  const type = ui.type,
    active = (type === "stock" || p.visit === type) && !off;
  const bank = type === "bank",
    stock = type === "stock";
  const title = bank
    ? active && p.privateBank
      ? p.privateBank.name + " · " + p.privateBank.level + " 级"
      : "中立银行 · 免费存取"
    : stock
      ? "股票交易"
      : (g.mapId === "maple" ? "枫桥" : "晴港") + "实业投资中心";
  const scroll = $("#dialog .finScroll")?.scrollTop || 0,
    rail = $("#dialog .railScroll")?.scrollTop || 0;
  const typing =
    document.activeElement?.id === "amount12" ? document.activeElement : null;
  if (active && ui.dragging && $(".track13 input")) {
    ui.deferred = true;
    return;
  }
  const feedback = $("#dialog .transactionTag");
  const chain = $("#dialog .chain")?.open;
  ui.paint = null;
  const content = bank ? banking(g, p, active) : exchange(g, p, stock, active);
  panel(
    icon(bank ? "bank" : stock ? "chart" : "factory") +
      title +
      "<small>" +
      (active
        ? stock && p.visit !== "stock"
          ? stockRate(g, p) === stockRates.exchange
            ? "证券交易所"
            : "场外交易"
          : p.remaining
            ? "途经 · 还剩 " + p.remaining + " 步"
            : "停留办理"
        : "随时查阅") +
      "</small>" +
      sea,
    content,
    mandatory(p, g),
  );
  paint();
  if ($("#dialog .finScroll")) $("#dialog .finScroll").scrollTop = scroll;
  if ($("#dialog .railScroll")) $("#dialog .railScroll").scrollTop = rail;
  if (typing && $("#amount12") && !ui.flash) {
    const input = $("#amount12");
    input.value = typing.value;
    input.focus({ preventScroll: true });
    input.setSelectionRange(typing.selectionStart, typing.selectionEnd);
  }
  if (feedback && !ui.flash) $("#dialog").append(feedback);
  if (chain && $(".chain")) $(".chain").open = true;
  if (ui.flash) {
    const { op, amount } = ui.flash;
    ui.flash = null;
    const cards = document.querySelectorAll(".walletPair>div");
    if (!ui.message && op === "transfer" && enabled("coins") && cards.length) {
      const mid = (el) => {
        const b = el.getBoundingClientRect();
        return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
      };
      coins(mid(cards[amount > 0 ? 0 : 1]), mid(cards[amount > 0 ? 1 : 0]));
    }
    const tag = document.createElement("div");
    tag.className = "transactionTag";
    tag.setAttribute("role", "status");
    tag.textContent =
      ui.message ||
      (op === "loan"
        ? "贷款已转入现金"
        : (amount > 0 ? "已存入 " : "已取出 ") + M(Math.abs(amount)));
    ui.message = null;
    $("#dialog").append(tag);
    setTimeout(() => tag.remove(), 1500);
  }
}
export function financeAck(op, p, error) {
  if (!ui?.pending) return;
  const tx = ui.pending;
  if (op && op !== tx.op) return;
  ui.pending = null;
  if (!op && !error) {
    ui.draft = 0;
    ui.drafts = {};
    ui.loaded = undefined;
    return;
  }
  ui.flash = tx;
  ui.message = error || (op === "repay" ? "贷款已还清" : "");
  if (op === "factoryTrade" || op === "stockTrade") {
    const r = p.fills[0],
      own = p.hold[tx.key] || 0;
    ui.message = `已${tx.amount > 0 ? "买入" : "卖出"} ${Math.abs(tx.amount)} 份${r.name}，${tx.amount > 0 ? "扣除存款" : "存款到账"} ${M(Math.abs(r.amount))}。${feeLabel(r.rate, r.fee)}，现持股 ${own * 5}%。`;
  }
  if (op === "transfer" || op === "factoryTrade" || op === "stockTrade") {
    const next = 0;
    if (tx.key != null) ui.drafts[tx.key] = next;
    if (tx.key == null || ui.key === tx.key) ui.draft = next;
    ui.invalid = false;
  }
}
export function financeClick(g, p, cmd, arg, action, refresh, leave) {
  const n = Number(arg),
    list = ui.type === "stock" ? g.stocks : g.firms;
  function send(op, amount, key) {
    if (ui.pending) return;
    const quote =
      op === "factoryTrade" || op === "stockTrade" ? ui.quote : null;
    ui.pending = { op, amount, key };
    paint();
    action(
      op,
      amount,
      quote ? key : p.bankSerial,
      quote || { revision: p.bankRevision, term: ui.term ?? 7 },
    );
  }
  if (
    (cmd === "confirmCash" || cmd === "confirmOrder") &&
    ui.paint &&
    !ui.draft &&
    !ui.invalid &&
    !ui.pending &&
    !mandatory(p, g)
  ) {
    leave();
    return true;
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
    case "more13":
      ui.detail = true;
      break;
    case "less13":
      ui.detail = false;
      break;
    case "pickFirm":
      ui.key = ui.type === "stock" ? "s" + n : list[n].id;
      if (ui.tab === "receipts") ui.tab = "";
      break;
    case "step":
      change(ui.draft + n);
      return true;
    case "edge":
      change(n < 0 ? ui.lo : ui.hi);
      return true;
    case "units":
      change(n);
      return true;
    case "confirmCash":
      if (ui.paint && !ui.invalid && ui.draft) send("transfer", ui.draft);
      return true;
    case "coverCash":
      send("transfer", bankNeed(g, p, locked(g, p)).transfer);
      return true;
    case "principal":
      ui.principal = n;
      break;
    case "term":
      ui.term = n;
      break;
    case "repayNow":
      send("repay");
      return true;
    case "borrowNow":
      send("loan", n);
      return true;
    case "confirmOrder":
      if (ui.paint && ui.draft && ui.draft >= ui.lo && ui.draft <= ui.hi)
        send(
          ui.type === "stock" ? "stockTrade" : "factoryTrade",
          ui.draft,
          ui.key,
        );
      return true;
    default:
      return false;
  }
  if ($(".finScroll")) $(".finScroll").scrollTop = 0;
  refresh();
  return true;
}
export function bindFinance(dlg, refresh) {
  dlg.addEventListener("change", ({ target }) => {
    if (!target.matches(".firmChoice")) return;
    // Both layouts use the same order drafts and selection handling.
    dlg.querySelector(`[data-cmd="pickFirm:${target.value}"]`)?.click();
    dlg.querySelector(".finScroll")?.scrollTo(0, 0);
  });
  dlg.addEventListener("pointerdown", (e) => {
    if (e.target.matches(".track13 input")) ui.dragging = true;
  });
  function release() {
    if (!ui?.dragging) return;
    ui.dragging = false;
    if (ui.deferred && dlg.open && dlg.dataset.page === ui.type) {
      ui.deferred = false;
      refresh();
    }
  }
  for (const event of ["pointerup", "pointercancel", "blur"])
    window.addEventListener(event, release);
  dlg.addEventListener("input", (e) => {
    const el = e.target;
    if (el.id === "amount12")
      change(/^[+-]?[0-9]+$/.test(el.value) ? Number(el.value) : NaN, true);
    if (el.matches(".track13 input")) {
      const n = Number(el.value),
        cap = n < 0 ? -ui.lo : ui.hi,
        unit = ui.type === "bank" ? 100 : 1;
      change(
        Math.sign(n) *
          (Math.abs(n) === 1000
            ? cap
            : Math.min(
                cap,
                unit * Math.round((cap * Math.abs(n)) / 1000 / unit),
              )),
      );
    }
  });
  dlg.addEventListener("focusin", (e) => {
    if (e.target.id === "amount12") e.target.select();
  });
  dlg.addEventListener(
    "wheel",
    (e) => {
      if (!e.target.closest(".track13")) return;
      e.preventDefault();
      change(ui.draft - Math.sign(e.deltaY) * (ui.type === "bank" ? 100 : 1));
    },
    { passive: false },
  );
  let delay, repeat;
  function stop() {
    clearTimeout(delay);
    clearInterval(repeat);
  }
  dlg.addEventListener("pointerdown", (e) => {
    const button = e.target.closest(".actions13 button");
    if (!button || button.disabled || e.button !== 0) return;
    stop();
    delay = setTimeout(
      () =>
        (repeat = setInterval(() => {
          if (
            button.disabled ||
            !button.isConnected ||
            !button.matches(":hover")
          )
            stop();
          else button.click();
        }, 150)),
      360,
    );
  });
  for (const event of ["pointerup", "pointercancel", "blur"])
    window.addEventListener(event, stop);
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
