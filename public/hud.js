import { insuredDays, insuranceStatus } from "./insurance.js";
import { stateName, nightsLeft } from "./stays.js";
import { stockFeeText } from "./economy.js";
import { eligible } from "./auction.js";
import { draw, colors } from "./art.js";
import { balances, worth } from "./game.js";
import { parcel, districts } from "./city.js";
import { tuning } from "./industry.js";

import { deck } from "./deck.js";
export const $ = (s) => document.querySelector(s);
// Preserve the same wallet, avatars and buttons on unrelated room snapshots.
const staticRows = new Set([
  "#wallet",
  "#ranks",
  "#friends",
  "#mode",
  "#crew",
  "#rankKey",
]);
const lastRow = new WeakMap();
export const html = (s, x) => {
  const node = $(s);
  if (staticRows.has(s)) {
    if (lastRow.get(node) === x) return;
    lastRow.set(node, x);
  }
  const tolls = s === "#wallet" && node.querySelector("#tolls");
  node.innerHTML = x;
  if (tolls) node.querySelector("#tolls").replaceWith(tolls);
  node.querySelectorAll("canvas[data-art]").forEach(draw);
};
export const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const fmt = (x) => x.toLocaleString("en-US");
export const money = (x) => "¥ " + fmt(x);
const paths = {
  health: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z",
  lock: "M5 10H19V21H5ZM8 10V7A4 4 0 0 1 16 7V10M12 14V17",
  bed: "M3 5v15m0-4h18v4M3 13h18v3M8 13V9h10a3 3 0 0 1 3 3v1M4 9h2v2H4z",
  pin: "M20 10c0 5-8 12-8 12s-8-7-8-12a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  chart: "M3 3v18h18M6 15l5-6 4 3 6-8M16 4h5v5",
  bag: "M4 8h16l1 13H3L4 8Zm4 2V7a4 4 0 1 1 8 0v3m-8 4h8",
  cash: "M3 5h18v14H3ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 12h.1M18 12h.1",
  map: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16M15 5v16",
  layers: "M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  compass: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM16 8l-6 2-2 6 6-2Z",
  down: "M6 9l6 6 6-6",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6m0-10h.01",

  friends:
    "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 1-.01 8 4 4 0 0 1 .01-8M16 4a4 4 0 0 1 0 7m2 4q5 0 4 6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 3q-1 .3-1 2m0 3h.01",
  bank: "M2 9h20L12 3 2 9Zm3 3v6m5-6v6m4-6v6m5-6v6M2 21h20",
  factory: "M3 21V4h4l1 8 6-4v4l7-4v13H3Zm5-5v1m4-1v1m4-1v1",
  crown: "M3 6l5 5 4-7 4 7 5-5-2 12H5L3 6Zm3 15h12",
  news: "M3 12h4l13-7v14L7 15H3zm4 3 2 6h3l-2-5M16 8v9",
  check: "M4 12l5 5L21 5",
  book: "M5 4h15v16H5q-2 0-2-2V6q0-2 2-2Zm-2 14q0-2 2-2h15M8 8h7",
  trophy:
    "M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H2q0 8 6 8m9-8h5q0 8-6 8m-4 1v6m-5 1h10",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2",
  coin: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 8l3 4 3-4m-6 5h6m-3-1v5",
};
export const icon = (name) =>
  '<svg viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
export const btn = (text, cmd, cls = "", off = false) =>
  '<button data-cmd="' +
  cmd +
  '" class="' +
  cls +
  '" ' +
  (off ? "disabled" : "") +
  ">" +
  text +
  "</button>";
const avatar = (i) => '<canvas data-art="hero' + i + '"></canvas>';

export function calendar(g, p) {
  const current = ((g.round - 1) % tuning.week) + 1;
  const left = tuning.week - current + 1;
  // The date and the harbour keep their animation across same-day snapshots.
  const number = $("#dayNumber");
  const day = String(g.round).padStart(2, "0");
  if (number.textContent !== day) number.textContent = day;
  $("#dayNumber").classList.toggle(
    "longDay",
    g.round >= 100 || g.limit >= 1000,
  );
  $("#dayLimit").textContent = "/ " + (g.limit || "∞");
  html(
    "#dayStats",
    `<span class="week" tabindex="0" data-tip="第 ${g.round + left - 1} 天结束时，银行按本周日均存款发利息，工厂按当天开始时持有的份数分红。第 ${g.round + left} 天开始时展示周报。">
 <i>${Array.from({ length: tuning.week }, (_, j) => '<i class="' + (j < current ? "on" : "") + '"></i>').join("")}</i>${left === 1 ? "明日周报" : left + " 天后周报"}</span>
 <span>第 ${Math.ceil(g.round / tuning.week)} 周 · 第 ${g.round + left - 1} 天结束后结算</span>
 ${
   p.cover >= g.round
     ? `<span tabindex="0" data-tip="人身保险 · ${insuranceStatus(g.round, p.cover)}${(
         p.policies || []
       )
         .filter((r) => r.end >= g.round)
         .map(
           (r) =>
             " · 第 " + r.start + "～" + r.end + " 天由" + esc(r.name) + "赔付",
         )
         .join("")}">保险剩 ${insuredDays(g.round, p.cover)} 天</span>`
     : ""
 }`,
  );
}
function breakdown(g, q) {
  const entries = Object.entries(balances(g, q)).filter(
    ([key, value]) => value || ["现金", "存款", "地产", "持股"].includes(key),
  );
  return `<div class="split">${entries.map(([key, v]) => `<div>${key}<b>${money(v)}</b></div>`).join("")}</div>`;
}
export function portfolio(g, q) {
  const lots = g.board.filter((t) => t.owner === q.id);
  const shares = [
    ...g.firms.map((f) => [f, f.id]),
    ...g.stocks.map((f, i) => [f, "s" + i]),
  ].filter(([, k]) => q.hold[k]);
  return `<div class="profile" style="--color:${colors[q.role]}">${avatar(q.role)}<b>${esc(q.name)}</b>净资产 <strong>${money(worth(g, q))}</strong></div>
 ${breakdown(g, q)}<p>夜校 · ${degrees[q.degree || 0]}　进度 ${q.study || 0} 点　周补贴 ${money(100 * (q.degree || 0))}</p>
 ${(q.policies || [])
   .filter((r) => r.end >= g.round)
   .map(
     (r) =>
       "<p>第 " + r.start + "～" + r.end + " 天 · " + esc(r.name) + "赔付</p>",
   )
   .join("")}
 ${q.loan ? "<p>第 " + q.loan.due + " 天还款 " + money(q.loan.amount) + "</p>" : ""}
 <details open><summary>地产 · ${lots.length} 块</summary>${lots.map((t) => btn(t.name + " · " + (t.lv ? t.lv + " 级" : "地皮"), "tile:" + t.parcel, "asset")).join("") || "<p>暂无地产</p>"}</details>
 <details open><summary>投资 · ${shares.length} 家</summary>${shares.map(([f, k]) => `<p>${f.name} · ${q.hold[k] * 5}%　${money(q.hold[k] * f.price)}</p>`).join("") || "<p>暂无持股</p>"}</details>
 ${btn(icon("pin") + "定位棋子", "locate:" + q.id, "ok full")}`;
}
import { degrees } from "./visits.js";
export function report(g, p, all) {
  const delta = p.delta;
  const row = (kind, label, x) =>
    `<div class="${kind}"><b>${label}</b><span>${esc(x)}</span></div>`;
  const events = [
    ...g.live.map((x) => row("live", "现场", x)),
    ...(p.report || []).map((x) => row("personal", "我的", x)),
    ...g.log.map((x) => row("local", g.round === 1 ? "提示" : "城市", x)),
  ];
  return (
    (delta == null
      ? ""
      : row(
          delta >= 0 ? "personal" : "live",
          "上轮",
          "净资产 " + (delta >= 0 ? "+" : "") + fmt(delta),
        )) + events.slice(0, all ? 100 : 12).join("")
  );
}

function auctionStatus(g) {
  const sale = g.sale;
  const lots = sale
    ? [
        [
          sale.site,
          (sale.bidders || []).filter((i) => !sale.passed.includes(i)),
        ],
      ]
    : Object.entries(g.auctions)
        .filter(([, a]) => a.phase !== "join")
        .map(([i, a]) => [i, a.members]);
  const active = new Map();
  for (const [i, ids] of lots)
    for (const id of ids)
      active.set(
        id,
        g.board[i].name + " · " + ids.map((j) => g.players[j].name).join("、"),
      );
  return {
    active,
    summary: lots.length ? "拍卖 " + lots.length + " 场" : "",
    status(id) {
      if (active.has(id))
        return `<small class="bidFloat"><svg viewBox="0 0 20 20"><path d="M8 1l8 8-4 4-8-8zM8 10l-6 6m8 2h8"/></svg>拍卖中</small>`;
      return "";
    },
  };
}
let previousFeed = [];
export function dashboard(g, p, code, seats, fresh) {
  const bids = auctionStatus(g);
  const sorted = [...g.players].sort((a, b) => worth(g, b) - worth(g, a));
  const lead = Math.max(1, worth(g, sorted[0]));
  html(
    "#wallet",
    `
<button class="floatKey" id="funds" data-panel="account" style="--color:${colors[p.role]}">
 ${avatar(p.role)}
 <span class="balances${Math.max(Math.abs(p.cash), Math.abs(p.bank)) >= 1000000 ? " wideAmount" : ""}"><span>${icon("cash")}现金<b>${fmt(p.cash)}</b></span><span>${icon("bank")}存款<b>${fmt(p.bank)}</b></span></span>${icon("down")}
 </button>
 <div role="status" id="tolls"></div>
 <section class="panel sheet" id="account" hidden>
 <div class="profile" style="--color:${colors[p.role]}">${avatar(p.role)}
 <button class="summary" data-cmd="portfolio:${p.id}"><small>${esc(p.name)} · 净资产 ${icon("info")}</small><strong>${money(worth(g, p))}</strong></button></div>
 ${breakdown(g, p)}
 <div class="personalState">${degrees[p.degree || 0]} · 学习进度 ${p.study || 0} 点<br>${insuranceStatus(g.round, p.cover)}${p.loan ? "<br>第 " + p.loan.due + " 天还款 " + money(p.loan.amount) : ""}</div>
 <div class="walletActions">
 ${btn(icon("factory") + "工厂" + (g.firms.some((f) => f.stage && p.hold[f.id]) ? " ⚠" : ""), "market")}${btn(icon("chart") + "股票", "stock")}${btn(icon("bank") + "银行", "bank")}
 </div>
 <div class="links">${btn("资产明细", "portfolio:" + p.id, "link")}${btn("资金流水", "flow", "link")}</div>
 </section>`,
  );
  const ready = sorted.filter((q) => q.ready).length;
  html(
    "#rankKey",
    icon("trophy") + "<span>" + ready + "/" + sorted.length + "</span>",
  );
  $("#rankKey").title = "财富排行 · 已结束 " + ready + "/" + sorted.length;
  html(
    "#crew",
    g.players
      .map((q) => {
        const away = code && !seats[q.id]?.online;
        const state = away
          ? "离线"
          : q.stay
            ? stateName(q)
            : q.ready
              ? "已结束"
              : q.roll
                ? "已掷骰"
                : "待行动";
        const badge = away
          ? "离"
          : q.stay
            ? icon(
                q.stay.type === "hotel"
                  ? "bed"
                  : q.stay.type === "hospital"
                    ? "health"
                    : "lock",
              )
            : q.ready
              ? icon("check")
              : "";
        return `<button class="seat ${q === p ? "self" : ""}" data-cmd="focus:${q.id}" title="${esc(q.name)} · ${state} · 点击定位" aria-label="定位${esc(q.name)}" style="--color:${colors[q.role]}" data-state="${state}"><i class="rankFace">${avatar(q.role)}${bids.status(q.id)}</i>${badge ? "<b>" + badge + "</b>" : ""}</button>`;
      })
      .join(""),
  );
  const feed = [...g.live, ...(p.report || []), ...g.log].slice(0, 12),
    badge = $("#feedKey b");
  const overlap = feed.findIndex((_, i) =>
    feed.slice(i).every((x, j) => x === previousFeed[j]),
  );
  const count =
    fresh || !$("#news").hidden
      ? 0
      : Number(badge.textContent) + (overlap < 0 ? feed.length : overlap);
  badge.hidden = !count;
  badge.textContent = String(Math.min(99, count));
  previousFeed = feed;
  html(
    "#ranks",
    `<div class="line"><b>${icon("trophy")}财富排行</b><small>${bids.summary || "已结束 " + ready + "/" + sorted.length}</small><button id="foldRanks" data-panel="ranks" aria-label="收起排行榜">收起 ${icon("down")}</button></div><div class="list">` +
      sorted
        .map((q, i) => {
          const score = worth(g, q);
          const state =
            code && !seats[q.id]?.online
              ? "离线"
              : q.stay
                ? stateName(q) + " " + nightsLeft(g, q) + "天"
                : q.ready
                  ? "已结束"
                  : q.roll
                    ? q.moveId === "stay"
                      ? "停留"
                      : q.teleported
                        ? "传送"
                        : q.roll + " 点"
                    : "";
          return `<div class="rank ${q === p ? "self" : ""}" style="--color:${colors[q.role]};--score:${Math.max(0, score / lead) * 100}%">
 <button class="follow" data-summary="${q.id}" data-cmd="focus:${q.id}" aria-label="定位${esc(q.name)}"><em>${i === 0 ? icon("crown") : i + 1}</em><i class="rankFace">${avatar(q.role)}${bids.status(q.id)}</i></button><button class="rankName" data-cmd="portfolio:${q.id}">${esc(q.name)}${q === p ? " <small>我</small>" : ""}</button>
 <small title="${q.stay ? "第 " + q.stay.until + " 天恢复移动" : state}">${state}</small><button class="net" data-summary="${q.id}" data-cmd="portfolio:${q.id}" aria-label="${esc(q.name)}的资产明细">${fmt(score)}</button></div>`;
        })
        .join("") +
      "</div>",
  );
  const scroll = $("#news .feed")?.scrollTop || 0;
  html(
    "#news",
    `<div class="line"><b>${icon("news")}海湾快讯</b>${btn("全部 ›", "news", "link")}</div><div class="feed">${report(g, p, false)}</div>`,
  );
  $("#news .feed").scrollTop = scroll;
  const hints = {
    market:
      "路过工厂交易所，买卖合计最多 2 份。正好停下，最多 4 份。随时可以看行情和周报。",
    stock:
      "今天结束行动前都能交易股票，确认后立即成交。买卖都收手续费，" +
      stockFeeText +
      "。",
    bank:
      "有欠款要先还。路过银行能存取款，正好停下还能贷款。存款周利率 " +
      tuning.bankRate * 100 +
      "%。",
    items:
      deck
        .filter((c) => p.cards[c.index])
        .map((c) => c.name + " × " + p.cards[c.index])
        .join("、") || "背包空空，停在道具或礼包上即可领取。",
    turn: "停在路口可以选择出发方向，途中经过路口时随机转向。",
    roll: "掷骰后出发。要控制点数，请先打开道具。",
  };
  for (const b of document.querySelectorAll(
    "#controls button,.walletActions button",
  )) {
    if (hints[b.dataset.cmd]) b.dataset.tip = hints[b.dataset.cmd];
  }
  for (const b of document.querySelectorAll("[data-summary]")) {
    const q = g.players[b.dataset.summary],
      t = g.board[parcel(q.pos, q)];
    const bid = bids.active.get(q.id);
    const sale = g.sale;
    const info = bid
      ? "拍卖中 · " + bid
      : sale
        ? !eligible(sale, q.id)
          ? "旁观"
          : sale.passed.includes(q.id)
            ? "已放弃"
            : "尚未出价"
        : "";
    b.dataset.preview =
      (info ? "<p>" + esc(info) + "</p>" : "") +
      `<strong>${esc(q.name)} · ${money(worth(g, q))}</strong><p>${districts[t.d]} · ${t.name}</p>${breakdown(g, q)}<small>${b.classList.contains("follow") ? "点击定位棋子" : "点击查看资产明细"}</small>`;
  }
  hidePeek();
}

const peek = $("#peek");
export function hidePeek() {
  peek.hidden = true;
}
function preview(e) {
  const b = e.target.closest("[data-tip],[data-preview]");
  if (!b || e.pointerType === "touch" || document.querySelector("dialog[open]"))
    return hidePeek();
  if (b.dataset.preview) peek.innerHTML = b.dataset.preview;
  else peek.textContent = b.dataset.tip;
  peek.hidden = false;
  const r = b.getBoundingClientRect(),
    w = peek.offsetWidth,
    h = peek.offsetHeight;
  const side = b.closest("aside")?.getBoundingClientRect().left;
  const left = side > w + 24 ? side - w - 12 : r.x + (r.width - w) / 2;
  const top =
    side > w + 24
      ? r.y + (r.height - h) / 2
      : r.top > h + 20
        ? r.top - h - 10
        : r.bottom + 10;
  peek.style.left = Math.max(8, Math.min(left, innerWidth - w - 8)) + "px";
  peek.style.top = Math.max(8, Math.min(top, innerHeight - h - 8)) + "px";
}
document.addEventListener("pointerover", preview);
document.addEventListener("pointerup", (e) => {
  if (e.pointerType === "touch" && e.target.closest("[data-tip]:not(button)"))
    preview({ target: e.target });
});
document.addEventListener("focusin", preview);
document.addEventListener("focusout", hidePeek);
document.addEventListener("scroll", hidePeek, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") hidePeek();
});
document.documentElement.addEventListener("pointerleave", hidePeek);
