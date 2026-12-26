import { cards, deck, movement, discount } from "./deck.js";
import { inventory, selectCard, announce, factoryInfo } from "./panels.js";
import { salePrice } from "./city.js";
import { stages } from "./industry.js";
let site = null,
  payKind = null;
import { rules } from "./visits.js";
import {
  districts,
  offices,
  parcel,
  businesses,
  levels,
  powers,
  fee,
  rent,
  cost,
  tiles,
  exits,
  arrow,
  signpost,
} from "./city.js";
import { updateMap, camera, inMotion } from "./map.js";
let extra = 0,
  activeAuction = "",
  offset = 0;
import {
  purchaseOpen,
  upgradeOpen,
  defaultDays,
  extensionDays,
  joinSeconds,
  bidSeconds,
  game,
  extend,
  act,
  bot,
  settle,
  expire,
  locked,
  worth,
  balances,
  market,
  goods,
  capacity,
  held,
  reserve,
} from "./game.js";
import { draw, paint, colors } from "./art.js";
const $ = (s) => document.querySelector(s);
const html = (s, x) => {
  $(s).innerHTML = x;
  $(s).querySelectorAll("canvas[data-art]").forEach(draw);
};
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fmt = (x) => x.toLocaleString("en-US");
const money = (x) => "¥ " + fmt(x);
const paths = {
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
const icon = (name) =>
  '<svg viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
const btn = (text, cmd, cls = "", off = false) =>
  '<button data-cmd="' +
  cmd +
  '" class="' +
  cls +
  '" ' +
  (off ? "disabled" : "") +
  ">" +
  text +
  "</button>";
const pet = (i) => '<canvas data-art="pet' + i + '"></canvas>';
let g,
  me = 0,
  ws,
  code = "",
  host,
  seats = [],
  seconds,
  until,
  timer,
  popup = "",
  sel = 0,
  resetMap = true,
  reconnect,
  name = "",
  grace = false;
const player = () => g.players[me],
  dlg = $("#dialog");
let notice;
function toast(text) {
  if (dlg.open) {
    let tip = document.createElement("p");
    tip.textContent = text;
    tip.className = "tip";
    dlg.querySelector(".tip")?.remove();
    dlg.querySelector(".head").after(tip);
    setTimeout(() => tip.remove(), 2700);
    return;
  }
  $("#toast").textContent = text;
  $("#toast").className = "on";
  clearTimeout(notice);
  notice = setTimeout(() => ($("#toast").className = ""), 2600);
}
let lastPolicy = "",
  lastVisit = "",
  roomLimit = defaultDays;
function solo(limit = defaultDays) {
  lastVisit = "";
  offset = 0;
  clearTimeout(timer);
  me = 0;
  code = "";
  dismissed = "";
  grace = false;
  resetMap = true;
  g = game(["小橘", "阿团", "可可", "桃桃"], limit);
  close();
  render();
}
function action(op, n, k) {
  const a = { op, n, k, round: g?.round };
  if (code) {
    if (ws?.readyState === 1) ws.send(JSON.stringify(a));
    else toast("正在重连");
    return;
  }
  if (op === "extend" || op === "finish") {
    if (op === "extend") extend(g, g.round);
    else if (g.over) g.final = true;
    else if (!g.limit) g.endRequested = true;
    close();
    render();
    finish();
    return;
  }
  expire(g);
  if (!act(g, player(), a)) {
    render();
    finish();
    toast("请检查可用余额和操作条件");
    return;
  }
  expire(g);
  const current = g;
  if (op === "roll")
    g.players.slice(1).forEach((p, i) =>
      setTimeout(
        () => {
          if (g === current && !code && g.round === a.round && !p.ready) {
            expire(g);
            bot(g, p);
            expire(g);
            render();
            finish();
          }
        },
        400 + i * 530,
      ),
    );
  render();
  finish();
}
function finish() {
  clearTimeout(timer);
  if (code || g.over) return;
  const pending = Object.values(g.auctions);
  const deadlines = pending.map((a) => a.end);
  for (const p of g.players)
    if (p.rentDue || p.navEnd) deadlines.push(p.rentDue?.end ?? p.navEnd);
  if (deadlines.length) {
    timer = setTimeout(
      () => {
        if (code) return;
        expire(g);
        render();
        finish();
      },
      Math.max(10, Math.min(...deadlines) - Date.now() + 5),
    );
  } else if (g.players.every((x) => x.ready))
    timer = setTimeout(() => {
      if (!code) {
        settle(g);
        close();
        render();
      }
    }, 380);
}
function join(id, key) {
  const socket = (ws = new WebSocket(
    (location.protocol === "https:" ? "wss" : "ws") + "://" + location.host,
  ));
  socket.onopen = () =>
    socket.send(
      JSON.stringify({
        op: "join",
        code: id,
        name,
        key,
        seconds,
        limit: roomLimit,
      }),
    );
  socket.onmessage = (e) => {
    if (ws !== socket) return;
    const m = JSON.parse(e.data);
    if (m.error) {
      if (code && g) offer();
      if (!code || key) {
        ws = null;
        socket.close();
        if (key) {
          leave();
          open("friends");
        }
      }
      toast(m.error);
      return;
    }
    if (key) resetMap = true;
    key = null;
    grace = m.grace;
    const first = code !== m.code;
    code = m.code;
    host = m.host;
    seats = m.seats;
    seconds = m.seconds;
    roomLimit = m.limit;
    until = Date.now() + m.left;
    offset = m.now - Date.now();
    me = m.id;
    sessionStorage.setItem("bay" + code, JSON.stringify({ name, key: m.key }));
    history.replaceState(null, "", "?room=" + code);
    if (!m.g) {
      clearTimeout(timer);
      resetMap = true;
      open("lobby");
      return;
    }
    if (first || popup === "lobby" || m.g.round !== g.round) {
      close();
      if (first) resetMap = true;
    }
    g = m.g;
    render();
  };
  socket.onclose = (ev) => {
    if (ev.code === 4001 && ws === socket) {
      leave();
      toast("座位已在其他窗口恢复");
      return;
    }
    if (ws !== socket) return;
    if (code) {
      toast("网络中断，正在恢复座位");
      reconnect = setTimeout(
        () => join(code, JSON.parse(sessionStorage.getItem("bay" + code)).key),
        1600,
      );
    } else toast("连接失败，请检查网络");
  };
}
function leave() {
  clearTimeout(reconnect);
  const old = ws;
  ws = null;
  old?.close();
  history.replaceState(null, "", location.pathname);
  solo();
}
// The instant action stays in the control bar. Only the optional prompt waits
// for the local pawn, and never interrupts another player's actions.
let dismissed = "",
  offerSignature = "";
const serverTime = () => Date.now() + (code ? offset : 0);
function landingKey() {
  const p = player();
  return [code, me, g.round, p.pos, p.rolledAt].join("/");
}
function dismissOffer() {
  dismissed = landingKey();
  if (code) sessionStorage.setItem("passed" + code, dismissed);
  $("#offer").hidden = true;
}
function offer() {
  const el = $("#offer"),
    p = player(),
    t = g.board[parcel(p.pos)],
    a = g.auctions[parcel(p.pos)],
    key = landingKey(),
    building = upgradeOpen(g, p);
  if (
    (!building && !purchaseOpen(g, p, serverTime())) ||
    inMotion() ||
    key === dismissed ||
    (code && sessionStorage.getItem("passed" + code) === key)
  ) {
    el.hidden = true;
    return;
  }
  const signature = [
    key,
    salePrice(g, t),
    p.active,
    p.cash,
    a?.end,
    t.lv,
    building,
    rent(t, g),
  ].join("/");
  if (!el.hidden && offerSignature === signature) return;
  offerSignature = signature;
  const amount = building ? cost(t) : salePrice(g, t),
    short = p.cash < (building ? buildCost(p, t) : amount);
  const next = building ? fee({ ...t, lv: t.lv + 1 }) + rent(t, g) - fee(t) : 0;
  const title =
    building && t.big ? t.name + " · " + businesses[t.kind][0] : t.name;
  const copy = building
    ? (t.lv === 0 ? "地皮" : t.big ? businesses[t.kind][0] : levels[t.lv]) +
      " " +
      t.lv +
      " 级 → " +
      (t.lv + 1) +
      " 级"
    : a
      ? '竞争报名剩余 <b data-time="' + a.end + '"></b>'
      : t.big
        ? "两格共用一地 · 首次升级后开业"
        : "普通住宅用地 · 报名 " + joinSeconds + " 秒";
  const label = building
    ? buildCost(p, t) < cost(t)
      ? "用券 / 升级"
      : "升级"
    : a
      ? "竞争购买"
      : t.big
        ? "选择业态"
        : "购买";
  const change = building
    ? '<div class="change">' +
      (t.big ? "落点费" : "整街租金") +
      " " +
      money(rent(t, g)) +
      " → " +
      money(next) +
      "</div>"
    : "";
  const art = building
    ? t.big
      ? String(t.kind + 2)
      : "home" + (t.lv + 1)
    : "lot";
  html(
    "#offer",
    '<div class="offerhead"><canvas data-art="' +
      art +
      '"></canvas><div><strong>' +
      title +
      "</strong><small>" +
      copy +
      "</small></div></div>" +
      '<div class="prices">' +
      (building ? "升级费" : "售价") +
      " <b>" +
      money(amount) +
      "</b>　现金 " +
      money(p.cash) +
      change +
      "</div>" +
      (short
        ? '<div class="short">现金不足，还差 ' +
          money(amount - p.cash) +
          "</div>"
        : "") +
      '<div class="pair">' +
      btn("放弃", "pass") +
      btn(
        label,
        building ? "build" : t.big ? "tile:" + parcel(p.pos) : "buy",
        "gold",
        short,
      ) +
      "</div>",
  );
  el.classList.toggle("aside", t.plot.y > tiles[p.pos].y + 0.5);
  el.hidden = false;
  clock();
}
$("#city").addEventListener("arrived", () => {
  controls(player(), g.board[parcel(player().pos)]);
  offer();
  visitPrompt();
});

function buildCost(p, t) {
  return p.cards[cards.building_coupon] && !p.active
    ? discount(cost(t))
    : cost(t);
}
function choices(p) {
  const t = g.board[parcel(p.pos)],
    sale = g.auctions[parcel(p.pos)];
  if (
    !p.roll ||
    p.ready ||
    g.over ||
    !salePrice(g, t) ||
    p.managed ||
    sale?.phase === "bid"
  )
    return "";
  if (purchaseOpen(g, p, serverTime())) {
    return t.big
      ? btn(
          (sale ? "竞争购买 · " : "选址建造 · ") + salePrice(g, t),
          "tile:" + parcel(p.pos),
          "gold",
          p.cash < salePrice(g, t),
        )
      : btn(
          (sale ? "竞争购买 " : "买地 ") + fmt(salePrice(g, t)),
          "buy",
          "gold",
          p.cash < salePrice(g, t),
        );
  }
  if (upgradeOpen(g, p))
    return btn(
      "升级 " + buildCost(p, t) + (buildCost(p, t) < cost(t) ? " 起" : ""),
      "build",
      "gold",
      p.cash < buildCost(p, t),
    );
  return "";
}
function controls(p, t) {
  const a = g.auctions[parcel(p.pos)],
    inside = a?.members.includes(me);
  const finished = g.players.filter((q) => q.ready).length,
    remind = code && !g.over && !p.ready && finished * 2 > g.players.length;
  const canTurn = exits(p).length > 1 && !p.ready && !p.remaining;
  let label = !p.roll
    ? districts[t.d] + " · " + t.name
    : (p.teleported
        ? "传送"
        : p.moveId === "stay"
          ? "停留"
          : p.dice.join(" + ") +
            (p.boost ? (p.boost > 0 ? " + " : " − ") + Math.abs(p.boost) : "") +
            (p.boost || p.dice.length > 1 ? " = " + p.roll : "") +
            " 点") +
      " · " +
      t.name;
  let hint =
    esc(p.effect) ||
    (!p.roll
      ? "每走 18 步领取 1,200"
      : t.owner < 0 && salePrice(g, t)
        ? "停留可购买，竞争报名 " + joinSeconds + " 秒"
        : "");
  let row = "";
  if (g.over) row = btn("查看排名", "result", "gold");
  else if (a?.phase === "bid" && inside && a.offers[me] == null) {
    row = btn("提交暗标", "auction", "gold");
  } else if (p.ready) {
    row =
      code &&
      !seconds &&
      host === me &&
      seats.every((s, i) => !s.online || g.players[i].ready) &&
      !Object.keys(g.auctions).length
        ? btn("跳过离线玩家", "skip", "gold")
        : "<b>等待结算 · " +
          g.players.filter((q) => q.ready).length +
          "/" +
          g.players.length +
          " 已准备</b>";
  } else {
    if (canTurn)
      row += btn(
        p.direction == null ? "选择方向" : arrow(p.pos, p.direction) + " 已选",
        "turn",
      );
    if (!p.roll) {
      row +=
        btn("道具 " + p.cards.reduce((a, b) => a + b, 0), "items") +
        btn(
          '<span class="die"><i></i><i></i><i></i><i></i><i></i></span>掷骰子' +
            (p.bonus ? " +" + p.bonus : ""),
          "roll",
          "gold roll",
        );
    } else
      row +=
        btn("道具", "items", "", inMotion()) +
        choices(p) +
        btn(icon("check") + "结束回合", "ready", remind ? "ok pulse" : "ok");
  }
  if (!p.ready && p.visit && !g.over && a?.phase !== "bid") {
    if (p.remaining) {
      label = offices[p.visit] + " · 还剩 " + p.remaining + " 步";
      row =
        btn("办理业务", p.visit) + btn("继续前进", "resume:" + p.pos, "gold");
    } else
      row =
        btn(p.visit === "insurance" ? "投保" : offices[p.visit], p.visit) + row;
  }
  if (p.visit === "navigate") {
    label = "导航 · 还剩 " + p.remaining + " 步";
    row = btn("选择方向", "navigate", "gold");
  }
  if (p.rentDue) row = btn("处理过路费", "rent", "gold");
  if (!p.roll && p.nav) hint = "导航生效 · 下个途经路口可选方向";
  if (!p.roll && p.turtle === g.round) hint = "乌龟卡 · 今天只走 1 步";
  else if (!p.roll && p.slow) hint = "交通管制 · 下次移动 −2 步";
  if (inside || (a && a.phase === "join"))
    hint =
      (a.phase === "join" ? "竞争报名" : "暗标") +
      " · " +
      a.members.length +
      '人 · <b data-time="' +
      a.end +
      '"></b>';
  else if (p.ready && Object.keys(g.auctions).length)
    hint =
      '等待地产交易 · <b data-time="' +
      Math.max(...Object.values(g.auctions).map((a) => a.end)) +
      '"></b>';
  if (p.remaining) hint = "办理或跳过后继续移动";
  if (p.reward?.day === g.round)
    hint = "礼盒 · " + powers[p.reward.kind] + " +1　" + hint;
  if (g.endRequested) hint = "本轮结束后公布最终排名";
  if (remind)
    hint =
      '<b class="reminder">' +
      finished +
      "/" +
      g.players.length +
      " 人已结束</b>　" +
      hint;
  html(
    "#controls",
    "<section><b>" +
      label +
      "</b><small>" +
      hint +
      "</small></section><div>" +
      row +
      "</div>",
  );
}

function auctionPanel() {
  const p = player(),
    a = g.auctions[parcel(p.pos)],
    t = g.board[parcel(p.pos)];
  if (
    !a ||
    a.phase !== "bid" ||
    !a.members.includes(me) ||
    a.offers[me] != null
  ) {
    close();
    return;
  }
  const price = salePrice(g, t) + extra;
  panel(
    "暗标竞价 · " + t.name,
    "<p>参与者 " +
      a.members.length +
      ' 人 · 剩余 <b data-time="' +
      a.end +
      '"></b></p><div class="detail">已扣底价 ' +
      money(salePrice(g, t)) +
      "，可加价 " +
      money(p.cash) +
      '<p>最高价者按报价成交，同价抽签，落选全额退款。超时按底价。</p></div><div class="trade">' +
      btn("−100", "raise:-100", "", extra < 100) +
      "<strong>" +
      money(price) +
      "</strong>" +
      btn("+100", "raise:100", "", extra + 100 > p.cash) +
      "</div>" +
      btn("确认报价 · 仅一次", "bid:" + price, "gold full"),
  );
}
function tilePanel() {
  const t = g.board[sel],
    p = player(),
    s = g.streets[t.street];
  const here =
    parcel(p.pos) === sel && p.roll && !p.ready && !p.managed && !g.over;
  const a = g.auctions[sel];

  const tip = {
    start: "起点也是路口。每走 18 步得 1,200。",
    blank: "休闲步道 · 自由通行。",
    fork: "正好停留可选下次出发方向，途中经过随机选路。",
    bank: "经过可存取款，停下还可贷款。",
    plaza: "大型用地前的公共广场，可自由通行。",
    park: "休假补贴 450",
    fate: "准确停下抽取个人命运。常见 70% · 稀有 25% · 罕见 5%。",
  };
  if (!salePrice(g, t)) {
    panel(
      t.office ? offices[t.office] : t.name,
      "<p>" + tip[t.office || t.base] + "</p>",
    );
    return;
  }
  const building = t.big ? businesses[t.kind] : null;
  let desc =
    '<div class="detail">' +
    districts[t.d] +
    " · " +
    s.trait +
    " · " +
    (t.big ? "独立大地块" : "人口 " + fmt(s.pop)) +
    " · 经济 " +
    s.ec +
    "<p>地价 " +
    money(salePrice(g, t)) +
    "　" +
    (t.owner < 0 ? "待售" : "业主 " + esc(g.players[t.owner].name)) +
    "</p>";
  if (t.owner >= 0)
    desc += t.big
      ? t.lv === 0
        ? "<h3>待建地皮 · 规划" +
          building[0] +
          "</h3>两格共用产权，首次升级后生效。当前不收过路费。"
        : "<h3>" +
          building[0] +
          " Lv." +
          t.lv +
          "</h3>" +
          building[2] +
          " 落点费 " +
          money(fee(t))
      : levels[t.lv] +
        " · 本地 " +
        fee(t) +
        " + 同街 " +
        (rent(t, g) - fee(t)) +
        " = 租金 " +
        rent(t, g);
  if (t.office)
    desc +=
      "<p>" +
      offices[t.office] +
      " · " +
      (t.office === "insurance" ? "停下强制投保" : "经过或停下交易") +
      "</p>";
  if (t.sealed)
    desc += "<p>查封至第 " + s.closed + " 天 · 不收租、不能升级</p>";
  if (t.boom) desc += "<p>涨价至第 " + s.raise[t.owner] + " 天 · 租金 +50%</p>";
  if (s.sale >= g.round) desc += "<p>地价减半至第 " + s.sale + " 天</p>";
  desc += "</div>";
  if (a)
    desc +=
      "<p>" +
      (a.phase === "join" ? "报名" : "竞价") +
      "中 · 首买 " +
      esc(g.players[a.members[0]].name) +
      " · " +
      a.members.length +
      ' 人 · <b data-time="' +
      a.end +
      '"></b></p>';
  if (t.big && t.owner < 0) {
    if (here && purchaseOpen(g, p, serverTime())) {
      desc +=
        "<h3>" +
        (a ? "竞争购买" : "购买地皮") +
        " · " +
        money(salePrice(g, t)) +
        "</h3><p>选择规划并支付底价。买下时为空地，不收费。下次停在任一临街格，可花 " +
        money(cost(t)) +
        " 建成一级。下列金额是开业后的落点费。</p>";
      desc +=
        '<div class="kinds">' +
        businesses
          .map(([name, price, what], k) =>
            btn(
              "<b>" + name + " · " + price + "</b><small>" + what + "</small>",
              "buy:" + k,
              "",
              p.cash < salePrice(g, t),
            ),
          )
          .join("") +
        "</div>";
    } else desc += "<p>大型地皮占两格道路，首次升级前不收费。</p>";
  } else if (here) desc += choices(p);
  panel(t.name, desc);
}
// The server keeps settled purchase receipts through round changes. An
// acknowledgement is local UI state and must never hold the room open.
const receipt = $("#receipt");
let soloAck = "";
function showReceipts() {
  const rows = player().receipts;
  const last = code ? sessionStorage.getItem("seenBid" + code) : soloAck;
  const next = rows[rows.findIndex((r) => r.key === last) + 1];
  if (!next) {
    receipt.close();
    return;
  }
  if (receipt.open && next.key === receipt.dataset.key) return;
  receipt.dataset.key = next.key;
  html(
    "#receipt",
    "<h2>" +
      (next.won ? "中标 · 购买成功" : "竞买结束 · 未中标") +
      "</h2><p>" +
      esc(next.winner) +
      " 以 <b>" +
      money(next.price) +
      "</b> 购得 " +
      next.name +
      "</p><div class='detail'>" +
      (next.won
        ? "已付底价 " +
          money(next.base) +
          "，补扣 " +
          money(next.price - next.base) +
          "。合计扣款 " +
          money(next.price)
        : "已退回底价 " + money(next.base)) +
      "</div>" +
      btn("知道了", "ack", "ok full"),
  );
  if (!receipt.open) receipt.showModal();
}
function acknowledge() {
  if (code) sessionStorage.setItem("seenBid" + code, receipt.dataset.key);
  else soloAck = receipt.dataset.key;
  receipt.close();
  showReceipts();
}
receipt.oncancel = (e) => {
  e.preventDefault();
  acknowledge();
};

function render() {
  let p = player(),
    t = g.board[parcel(p.pos)];
  html("#mode", code ? "房间 " + code : "单人试玩");
  html("#friends", icon("friends") + (code ? "房间信息" : "好友联机"));
  updateMap(g, me, resetMap);
  resetMap = false;
  html(
    "#bar",
    "<span>第 <strong>" +
      String(g.round).padStart(2, "0") +
      "</strong> / " +
      (g.limit || "∞") +
      " 天</span>" +
      (g.round % 7 === 0 ? "<span>周报 · 结息日</span>" : "") +
      (p.cover >= g.round ? "<span>保至 " + p.cover + " 天</span>" : "") +
      "<span>" +
      icon("clock") +
      '<b id="clock"></b></span>',
  );
  controls(p, t);
  visitPrompt();
  offer();
  const a = g.auctions[parcel(p.pos)];
  if (a?.phase === "bid" && a.members.includes(me) && a.offers[me] == null) {
    const key = g.round + "-" + p.pos + "-" + a.end;
    if (activeAuction !== key) {
      activeAuction = key;
      extra = 0;
      open("auction");
    } else if (popup === "auction") auctionPanel();
  } else if (popup === "auction") close();
  clock();
  html(
    "#wallet",
    '<div class="line"><b>我的资产</b><strong>' +
      money(worth(g, p)) +
      '</strong></div><div class="balances"><div>随身现金<b>' +
      money(p.cash) +
      "</b></div><div>银行存款<b>" +
      money(p.bank) +
      '</b></div></div><div class="walletActions">' +
      btn(icon("factory") + "工厂", "market", "ok") +
      btn("股票", "stock") +
      btn(icon("bank") + "银行", "bank") +
      "</div>",
  );
  const sorted = [...g.players].sort((a, b) => worth(g, b) - worth(g, a));
  html(
    "#ranks",
    '<div class="line"><b>' +
      icon("trophy") +
      "财富排行</b><small>净资产</small></div>" +
      sorted
        .map(
          (q, i) =>
            '<div data-focus="' +
            q.id +
            '" title="查看位置" class="rank ' +
            (q === p ? "self" : "") +
            '" style="--color:' +
            colors[q.id] +
            '"><em>' +
            (i + 1) +
            "</em>" +
            pet(q.id) +
            "<span>" +
            esc(q.name) +
            (q === p ? " <small>我</small>" : "") +
            "</span><small>" +
            (code && !seats[q.id]?.online
              ? "离线"
              : q.roll
                ? (q.moveId === "stay"
                    ? "停留"
                    : q.teleported
                      ? "传送"
                      : q.roll + " 点") + (q.ready ? " ✓" : "")
                : q.ready
                  ? "已好"
                  : "") +
            "</small><b>" +
            fmt(worth(g, q)) +
            "</b></div>",
        )
        .join(""),
  );
  html(
    "#news",
    '<div class="line"><b>' +
      icon("news") +
      "海湾快讯</b>" +
      btn("全部 ›", "news", "link") +
      '</div><div class="feed">' +
      report(false) +
      "</div>",
  );
  if (
    (popup === "insurance" && !p.visit) ||
    (grace && ["stock", "market", "bank"].includes(popup))
  )
    close();
  if (p.policy?.day === g.round && lastPolicy !== landingKey()) {
    lastPolicy = landingKey();
    toast(
      "保险骰 " +
        p.policy.die +
        " 点 · 保费 " +
        p.policy.premium +
        " · 保至第 " +
        p.cover +
        " 天",
    );
  }
  if (g.over) open("result");
  else if (
    popup === "market" ||
    popup === "stock" ||
    popup === "insurance" ||
    popup === "tile" ||
    popup === "bank" ||
    popup === "news"
  )
    refresh();
  showReceipts();
}
function report(all) {
  let p = player(),
    delta = p.delta;
  return (
    (delta == null
      ? ""
      : "<div><b>上轮净资产 " +
        (delta >= 0 ? "+" : "") +
        fmt(delta) +
        "</b></div>") +
    [...g.live, ...(p.report || []), ...g.log]
      .slice(0, all ? 100 : 5)
      .map((x) => "<div>" + esc(x) + "</div>")
      .join("")
  );
}
function clock() {
  for (const el of document.querySelectorAll("[data-time]"))
    el.textContent =
      (Math.max(0, +el.dataset.time - serverTime()) / 1000).toFixed(1) + " 秒";

  const end = $("#offer [data-time]")?.dataset.time;
  if (end && +end <= serverTime()) $("#offer").hidden = true;
  if ($("#clock"))
    $("#clock").textContent =
      code && seconds
        ? (grace ? "落点 " : "") +
          Math.max(0, Math.ceil((until - Date.now()) / 1000)) +
          " s"
        : "不限时";
}
setInterval(clock, 250);
function close() {
  popup = "";
  dlg.close();
}
function open(type, k) {
  if (k != null) sel = k;
  if (popup !== type) dlg.scrollTop = 0;
  popup = type;
  refresh();
  if (!dlg.open) dlg.showModal();
}
function panel(title, body, lock = false) {
  let top = dlg.scrollTop;
  html(
    "#dialog",
    '<div class="head"><h2>' +
      title +
      "</h2>" +
      (lock ? "" : btn("×", "close", "x")) +
      "</div>" +
      body,
  );
  dlg.scrollTop = top;
}
function visitPrompt() {
  const p = player();
  if (
    (popup === "rent" && !p.rentDue) ||
    (popup === "navigate" && p.visit !== "navigate")
  )
    close();
  if (inMotion()) return;
  announce(g, p, esc);
  if (p.rentDue) {
    if (popup !== "rent") open("rent");
    return;
  }
  if (!p.visit || p.ready || g.over || grace) return;
  const key = landingKey() + "/" + p.visit;
  if (lastVisit === key || popup === "auction") return;
  lastVisit = key;
  open(p.visit, 0);
}
function visitFooter(p, type) {
  if (p.visit !== type) return "";
  if (p.remaining)
    return (
      (p.cards[cards.sweeper] && !p.moveId
        ? btn("机器娃娃 · 清扫余下路程", "clearRoad", "full")
        : "") +
      btn(
        "办完出发 · 继续走 " + p.remaining + " 步",
        "resume:" + p.pos,
        "gold full",
      )
    );
  const a = g.auctions[parcel(p.pos)];
  return (
    '<div class="pair">' +
    choices(p) +
    btn("返回棋盘", "close", "ok") +
    "</div>" +
    (a?.phase === "join"
      ? '<p>竞购报名剩余 <b data-time="' + a.end + '"></b></p>'
      : "")
  );
}
function marketPanel(p, type, off) {
  const stock = type === "stock",
    list = stock ? g.stocks : g.firms;
  if (!list.length)
    return panel(
      "工厂交易所",
      "<p>暂无企业挂牌，等待新厂投产。</p>" + visitFooter(p, type),
    );
  if (!list[sel]) sel = 0;
  const f = list[sel],
    m = market(g),
    key = (i) => (stock ? "s" + i : list[i].id),
    k = key(sel);
  const own = p.hold[k] || 0,
    n = p.orders[k] || 0,
    free = 20 - held(g, k),
    avail = p.bank - reserve(g, p);
  const status = (q) =>
    stock
      ? (q.change > 0 ? "↑ +" : q.change < 0 ? "↓ " : "") +
        q.change +
        " · " +
        (q.risk > 5 ? "活跃" : "稳健")
      : q.stage
        ? stages[q.stage]
        : goods[q.type] +
          " · " +
          (q.trend > 0
            ? "扩产"
            : q.trend < 0
              ? "减产"
              : m[q.type].d > m[q.type].s * 1.08
                ? "紧缺"
                : m[q.type].s > m[q.type].d * 1.08
                  ? "过剩"
                  : "平稳");
  const cards = list
    .map((q, i) =>
      btn(
        "<b>" +
          q.name +
          "</b><small>" +
          status(q) +
          "</small><strong>" +
          money(q.price) +
          "</strong><small>持股 " +
          (p.hold[key(i)] || 0) * 5 +
          "%" +
          (stock ? "" : " · 分红 " + q.dividend) +
          "</small>" +
          (p.orders[key(i)]
            ? "<small>委托 " + p.orders[key(i)] + " 份</small>"
            : ""),
        type + ":" + i,
        i === sel ? "chosen" : "",
      ),
    )
    .join("");
  const detail = stock
    ? "上轮涨跌 " +
      (f.change > 0 ? "+" : "") +
      f.change +
      "　持仓浮盈 " +
      money(own * f.price - (p.basis[k] || 0)) +
      "<p>本期只计价差，终局按最新价估值。</p>" +
      (f.correction
        ? "今日收盘修正 " +
          Math.max(-10, Math.min(10, f.correction)) +
          " 个百分点"
        : "")
    : f.trait +
      " · " +
      f.bio +
      "<p>需求 / 供应 " +
      m[f.type].d +
      " / " +
      m[f.type].s +
      "　产能 " +
      capacity(f) +
      "　上轮利润 " +
      money(f.profit) +
      "</p>" +
      factoryInfo(f, g.round);
  const enabled = !off && p.visit === type;
  const trade = !enabled
    ? "<p class='muted'>仅供查看 · 经过或停在" +
      offices[type] +
      "时可买卖。</p>"
    : '<div class="trade">' +
      btn("−", "order:" + (n - 1), "", n <= -own) +
      "<b>" +
      (!n
        ? "未下单"
        : (n > 0 ? "买入 " : "卖出 ") +
          Math.abs(n) +
          " 份 · " +
          Math.abs(n) * 5 +
          "% · " +
          money(Math.floor(Math.abs(n) * f.price * (n < 0 ? 0.95 : 1)))) +
      "</b>" +
      btn(
        "+",
        "order:" + (n + 1),
        "",
        n >= free || (n >= 0 && f.price > avail),
      ) +
      "</div><p class='muted'>加减即下单，调回 0 撤单。卖出扣 5%，轮末同价成交。" +
      (stock ? "" : "每 7 天按原持股分红。") +
      "</p>";
  panel(
    offices[type],
    "<p>可用存款 <b>" +
      money(avail) +
      "</b>　每份 5% · " +
      (p.visit === type ? "正在办理" : "行情") +
      "</p><div class='companies " +
      (stock ? "quotes" : "") +
      "'>" +
      cards +
      "</div><div class='detail'><b>" +
      f.name +
      " · " +
      f.news +
      "</b><br>" +
      detail +
      "持有 " +
      own +
      " 份　可购 " +
      free +
      " 份　每份 " +
      money(f.price) +
      "</div>" +
      trade +
      visitFooter(p, type),
  );
}
function bankPanel(p, off) {
  const avail = p.bank - reserve(g, p);
  const loan = p.loan
    ? "第 " + p.loan.due + " 天自动还款 " + money(p.loan.amount)
    : "准确停在银行可借 " +
      money(rules.loan) +
      "，" +
      rules.term +
      " 天后自动从现金偿还 " +
      money(rules.repayment) +
      "。";
  const enabled = p.visit === "bank" && !off;
  panel(
    "港口银行",
    "<p>周利率 0.5% · 按日末余额平均计息 · 每周自动复利<br>下一结息日为第 " +
      (g.round + 6 - ((g.round - 1) % 7)) +
      " 天 · 上周利息 " +
      money(p.interest || 0) +
      "</p>" +
      "<div class='detail'>随身现金 " +
      money(p.cash) +
      "　可用存款 " +
      money(avail) +
      "<p>投资预留 " +
      money(reserve(g, p)) +
      "　竞价预留 " +
      money(locked(g, p)) +
      "</p></div>" +
      (enabled
        ? "<div class='pair'>" +
          [500, 1000, -500, -1000, 5000, -5000]
            .map((n) =>
              btn(
                (n > 0 ? "存入 " : "取出 ") + fmt(Math.abs(n)),
                "cash:" + n,
                "",
                n > 0 ? p.cash - locked(g, p) < n : avail + n < 0,
              ),
            )
            .join("") +
          "</div>"
        : "<p>路过或停在东南交叉口的银行时可存取款。</p>") +
      "<p>" +
      loan +
      "</p>" +
      (enabled && !p.remaining && !p.loan
        ? btn("申请贷款", "loan", "full")
        : "") +
      "<p>人身保险 · " +
      (p.cover >= g.round ? "保障至第 " + p.cover + " 天" : "未参保") +
      "　准确停在海湾保险时投保。</p>" +
      visitFooter(p, "bank"),
  );
}
function refresh() {
  let p = player(),
    off = p?.ready || g.over || (code && grace);
  if (["market", "stock"].includes(popup)) marketPanel(p, popup, off);
  if (popup === "bank") bankPanel(p, off);
  if (popup === "insurance") {
    panel(
      "海湾保险 · 强制投保",
      "<p>掷一枚保险骰，每点保障 5 天，每天 " +
        rules.premium +
        " 元。已有保单自动续期。遭遇人身伤害时按事件赔付。</p>" +
        "<div class='detail'>" +
        (p.cover >= g.round
          ? "当前保障至第 " + p.cover + " 天"
          : "当前未投保") +
        " · " +
        g.board[parcel(p.pos)].name +
        "</div>" +
        btn("掷保险骰", "insure", "gold full") +
        "<p>购地、升级或结束回合前若未掷骰，系统会自动办理。</p>" +
        visitFooter(p, "insurance"),
    );
  }
  if (popup === "tile") tilePanel();
  if (popup === "auction") auctionPanel();
  if (popup === "turn")
    panel(
      "岔路选向",
      "<p>选择下一次出发的方向。未选择时随机出发，移动途中由系统选路。</p>" +
        exits(p)
          .map((i) =>
            btn(
              arrow(p.pos, i) +
                " " +
                signpost(p.pos, i) +
                (p.direction === i ? " ✓" : ""),
              "direction:" + i,
              "full",
            ),
          )
          .join(""),
    );
  if (popup === "items") panel("我的道具", inventory(g, p, btn));
  if (popup === "pick") panel(deck[sel].name, selectCard(g, p, sel, btn, site));
  if (popup === "rent" && p.rentDue)
    panel(
      "是否使用免租卡？",
      "<p>整街租金 " +
        money(p.rentDue.amount) +
        " · 剩余 <b data-time='" +
        p.rentDue.end +
        "'></b></p><p>超时按普通方式支付，优先保留免租卡。</p>" +
        btn("免租 · 本次不付款", "payRent:1", "gold full") +
        btn(
          p.cards[2]
            ? "使用减租券 · 支付 " + money(discount(p.rentDue.amount))
            : "支付 " + money(p.rentDue.amount),
          "payRent:0",
          "full",
        ),
      true,
    );
  if (popup === "navigate")
    panel(
      "导航 · 选择接下来的方向",
      "<p>还剩 " +
        p.remaining +
        " 步 · 超时随机选择 <b data-time='" +
        p.navEnd +
        "'></b></p>" +
        exits(p)
          .map((i) =>
            btn(arrow(p.pos, i) + " " + signpost(p.pos, i), "go:" + i, "full"),
          )
          .join(""),
      true,
    );
  if (popup === "pay") {
    const t = g.board[parcel(p.pos)],
      build = payKind.build,
      amount = build ? cost(t) : salePrice(g, t);
    panel(
      t.name + (build ? " · 升级" : " · 购地"),
      "<p>" +
        deck[cards[build ? "building_coupon" : "buy_coupon"]].description +
        "</p>" +
        btn(
          build
            ? "建设券 · 支付 " + money(discount(amount))
            : "使用补贴卡 · 先付 " + money(amount),
          "confirmPay:1",
          "gold full",
          p.cash < (build ? discount(amount) : amount),
        ) +
        btn(
          "不用券 · 支付 " + money(amount),
          "confirmPay:0",
          "full",
          p.cash < amount,
        ),
    );
  }
  if (popup === "news")
    panel("海湾快讯", '<div class="feed">' + report(true) + "</div>");
  if (popup === "help")
    panel(
      "玩法指南",
      "<h3>每天一回合 · 按净资产排名</h3><p>所有人同步行动。每走 18 步领 1,200。停在岔路可选下次方向，途中随机。环路连接两条近道和海湾休闲路。准确停在礼盒上可领道具。开局选择北岸环路，用遥控骰走 5 步到国际中心。选北湾近道走 5 步则途经工厂交易所，再到命运格。拖动、滚轮、点小地图或排行头像查看位置，空格回到自己。</p><h3>买地与收租</h3><p>落脚弹出提示，放弃仍能在准备前从底栏购买。点击购买立即扣底价，" +
        joinSeconds +
        " 秒内有对手报名则暗标 " +
        bidSeconds +
        " 秒，落选全退。准备后仍需处理暗标。产权确认前免租，之后踩地即时支付本格全租和同街同主其他地块半租。</p><p>沿道路行走，点击路旁地块查看详情。地皮上的头像代表业主。普通住宅地从空地起收租，最高五级。大型地产临街两格，购买时选定规划，首次升级前没有任何收费或效果。业主再次停在任一格可升级，最高三级，改建需使用改建卡。暂允许负现金。</p><h3>投资与联机</h3><p>经过交易所用存款买卖工厂或股票，每份 5%。工厂每天经营，每 7 天分红和重估，连续亏损存在破产风险。银行按日均存款每周结息 0.5%。东南路口办理银行业务。停在海湾保险必须投保。金融设施不影响同格住宅业务。净资产扣除应还贷款。单人局有三位电脑对手，联机可选倒计时，超时自动掷骰。</p>" +
        btn(
          `重开单人局 · ${defaultDays} 天 / 无限`,
          "restart",
          "full",
          !!code,
        ) +
        (!code && !g.limit && !g.over
          ? btn(
              g.endRequested ? "已安排本轮结算" : "本轮结束后结算",
              "finish",
              "full",
              g.endRequested,
            )
          : ""),
    );
  if (popup === "restart")
    panel(
      "重新开始？",
      "<p>当前单人进度将清空。</p>" +
        btn(defaultDays + " 天 · 可续战", "solo", "gold full") +
        btn("无限回合", "endless", "full"),
    );
  if (popup === "result") {
    let actions =
      !code || host === me
        ? g.final
          ? btn(
              code ? "同房再开" : "再玩一局",
              code ? "again" : "solo",
              "gold full",
            )
          : btn(
              "继续战斗 · 再战 " + extensionDays + " 天",
              "extend",
              "gold full",
            ) + btn("结束本局", "finish", "full")
        : "<p>等待房主选择</p>";
    panel(
      "第 " + g.round + " 天 · " + (g.final ? "最终排名" : "阶段排名"),
      "<h3>净资产排名</h3>" +
        $("#ranks").innerHTML +
        '<div class="detail"><b>我的资产</b><br>' +
        Object.entries(balances(g, p))
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => k + " " + money(v))
          .join("　") +
        "</div>" +
        actions +
        (code ? btn("退出房间", "leave", "full") : ""),
      true,
    );
  }
  if (popup === "offline")
    panel(
      "单人离线版",
      "<p>好友联机需要运行 Node.js 房间服务。当前离线文件可以直接和三位电脑对手完成一局。</p>",
    );
  if (popup === "friends")
    panel(
      "好友联机",
      '<p>2–6 人 · 进入房间将离开当前单人局。</p><label>昵称<input id="nick" maxlength="8" placeholder="取个名字"></label><label>加入房间<input id="room" maxlength="6" placeholder="输入六位房间号" value="' +
        esc(new URLSearchParams(location.search).get("room") || "") +
        '"></label>' +
        btn("加入房间", "join", "ok full") +
        '<hr><label>总天数<select id="limit"><option value="' +
        defaultDays +
        '">' +
        defaultDays +
        ' 天 · 可续战</option><option value="0">无限回合</option></select></label><label>新房间每轮时长<select id="seconds">' +
        [30, 45, 60, 15, 20, 0]
          .map(
            (n) =>
              '<option value="' +
              n +
              '">' +
              (n ? n + " 秒" : "不限时") +
              "</option>",
          )
          .join("") +
        "</select></label>" +
        btn("创建房间", "create", "gold full"),
    );
  if (popup === "lobby" || popup === "info")
    panel(
      "房间 " + code,
      "<p>" +
        (roomLimit ? roomLimit + " 天 · 可续战" : "无限回合") +
        "　每轮 " +
        (seconds ? seconds + " 秒" : "不限时") +
        "　" +
        seats.length +
        " / 6 人</p>" +
        seats
          .map(
            (s, i) =>
              "<p>" +
              esc(s.name) +
              "　" +
              (s.online
                ? i === host
                  ? "房主"
                  : s.ready
                    ? "已准备"
                    : "在线"
                : "离线") +
              "</p>",
          )
          .join("") +
        btn("复制邀请链接", "copy", "full") +
        (popup === "info" && host === me && !g.limit
          ? btn("本轮结束后结算", "finish", "full", g.endRequested)
          : "") +
        (popup === "lobby"
          ? host === me
            ? btn(
                "开始游戏",
                "start",
                "ok full",
                seats.length < 2 || seats.some((s, i) => i !== me && !s.ready),
              )
            : btn(seats[me].ready ? "取消准备" : "准备", "prepare", "ok full")
          : "") +
        btn("退出房间", "leave", "full"),
      popup === "lobby",
    );
}
function click(e) {
  const el = e.target.closest("button");
  if (!el) {
    const r = e.target.closest("[data-focus]");
    if (r) camera("focus", +r.dataset.focus);
    return;
  }
  const [cmd, arg] = (el.dataset.cmd || el.id).split(":"),
    n = Number(arg);
  if (cmd === "clearRoad") {
    if (!inMotion()) action("card", cards.sweeper);
    return;
  }
  if (cmd === "items" && inMotion()) return;
  if (cmd === "pick" || cmd === "site" || cmd === "street") {
    if (cmd === "pick") {
      site = null;
      open("pick", n);
    } else {
      site = n;
      refresh();
    }
    if (cmd !== "street") dlg.scrollTop = 0;
    return;
  }
  if (cmd === "withdrawNow" && !$("#withdraw").reportValidity()) return;
  if (cmd === "withdrawNow" || cmd === "use") {
    const c = deck[sel],
      k = cmd === "withdrawNow" ? Number($("#withdraw").value) : n;
    close();
    if (movement.includes(c.id)) action("roll", k, c.id);
    else action("card", c.index, k);
    return;
  }
  if (cmd === "go" || cmd === "payRent") {
    close();
    action(cmd === "go" ? "navigate" : "rent", n, player().pos);
    return;
  }
  if (cmd === "confirmPay") {
    close();
    action(payKind.build ? "build" : "buy", n, payKind.kind);
    return;
  }
  if (
    (cmd === "build" || cmd === "buy") &&
    !player().active &&
    player().cards[cards[cmd === "build" ? "building_coupon" : "buy_coupon"]]
  ) {
    payKind = { build: cmd === "build", kind: arg == null ? null : n };
    open("pay");
    return;
  }
  if (["extend", "finish", "resume", "insure", "loan"].includes(cmd)) {
    if (cmd !== "loan") close();
    action(cmd, Number.isFinite(n) ? n : undefined);
    return;
  }
  if (["roll", "ready", "start", "prepare", "again", "skip"].includes(cmd)) {
    action(cmd);
    return;
  }
  if (cmd === "ack") {
    acknowledge();
    return;
  }
  if (cmd === "pass") {
    dismissOffer();
    return;
  }
  if (cmd === "tile" && n === parcel(player().pos) && player().roll)
    dismissOffer();
  if (cmd === "buy" || cmd === "build") $("#offer").hidden = true;
  if (cmd === "order")
    action(cmd, n, popup === "stock" ? "s" + sel : g.firms[sel].id);
  else if (["zoom", "focus", "overview"].includes(cmd))
    camera(cmd, arg == null ? null : n);
  else if (cmd === "raise") {
    extra = Math.max(0, extra + n);
    auctionPanel();
    clock();
  } else if (["buy", "build", "direction", "dice", "bid"].includes(cmd)) {
    close();
    if (cmd === "buy" || cmd === "build")
      action(cmd, 0, arg == null ? null : n);
    else action(cmd === "dice" ? "roll" : cmd, n);
  } else if (cmd === "cash") action("transfer", n);
  else if (cmd === "stock" || cmd === "market") open(cmd, n || 0);
  else if (cmd === "close") close();
  else if (cmd === "friends")
    open(location.protocol === "file:" ? "offline" : code ? "info" : "friends");
  else if (cmd === "create" || cmd === "join") {
    name = $("#nick").value.trim();
    seconds = +$("#seconds").value;
    roomLimit = +$("#limit").value;
    const id = cmd === "join" ? $("#room").value.trim() : "";
    if (!name || (cmd === "join" && !/^\d{6}$/.test(id)))
      return toast("请填写昵称和正确的房间号");
    join(id);
  } else if (cmd === "leave") leave();
  else if (cmd === "copy")
    navigator.clipboard
      .writeText(location.href)
      .then(() => toast("已复制邀请链接"))
      .catch(() => toast("房间号 " + code));
  else if (cmd === "endless") solo(0);
  else if (cmd === "solo") solo();
  else open(cmd, arg == null ? null : n);
}
document.addEventListener("click", click);
dlg.addEventListener("cancel", (e) => {
  if (["lobby", "result", "navigate", "rent"].includes(popup))
    e.preventDefault();
  else popup = "";
});
html("#help", icon("help") + "玩法");
$("#city").addEventListener("inspect", (e) => {
  if (player().roll && parcel(player().pos) === e.detail) dismissOffer();
  open("tile", e.detail);
});
document.addEventListener("keydown", (e) => {
  if (!dlg.open && !receipt.open && e.code === "Space") {
    e.preventDefault();
    camera("focus");
  }
});
solo();
paint();
const room = new URLSearchParams(location.search).get("room");
if (room) {
  let saved = JSON.parse(sessionStorage.getItem("bay" + room));
  if (saved) {
    name = saved.name;
    join(room, saved.key);
  } else open("friends");
}
