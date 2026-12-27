import { opening, newspaper, dayChange, paperReady } from "./notices.js";
import { inspect, upgradeQuote } from "./inspection.js";
import { preferences, enabled } from "./motion.js";
import { feedback, readBag, getBag } from "./feedback.js";
import { roles } from "./roles.js";
import { play } from "./sound.js";
import { eligible, minimum, sources } from "./auction.js";
import { give, cards, deck, movement, discount } from "./deck.js";
import { inventory, selectCard, announce, factoryInfo } from "./panels.js";
import { factoryQuota } from "./economy.js";
import { stages, tuning } from "./industry.js";
let site = null,
  payKind = null;
import { rules } from "./visits.js";
import {
  districts,
  service,
  salePrice,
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
import {
  playerPoint,
  arrivalDelay,
  updateMap,
  camera,
  inMotion,
} from "./map.js";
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
import { paint } from "./art.js";
import {
  $,
  html,
  esc,
  fmt,
  money,
  btn,
  icon,
  dashboard,
  calendar,
  report,
  portfolio,
  hidePeek,
} from "./hud.js";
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
let diceGranted = false;
let soloRole = 0;
try {
  const saved = Number(localStorage.getItem("seaside-role"));
  if (Number.isInteger(saved) && roles[saved]) soloRole = saved;
} catch {}
function solo(limit = defaultDays) {
  diceGranted = false;
  lastVisit = "";
  offset = 0;
  clearTimeout(timer);
  me = 0;
  code = "";
  dismissed = "";
  pendingTurn = "";
  grace = false;
  resetMap = true;
  seenNotice = seenResult = 0;
  seenCall = "";
  const lineup = [
    soloRole,
    ...[2, 3, 1, 4, 5, 0].filter((i) => i !== soloRole),
  ].slice(0, 4);
  g = game(
    lineup.map((i) => roles[i].name),
    limit,
    lineup,
  );
  close();
  render();
}
let pendingTurn = "",
  lastTurn = 0;
function cue(op, p = player()) {
  if (["build", "complete"].includes(op)) play("build");
  if (["buy", "transfer", "loan", "insure"].includes(op)) play("money");
  if (op === "card" || (op === "roll" && p?.moveId)) play("item");
}
function action(op, n, k) {
  const a = { op, n, k, round: g?.round };
  if (code) {
    if (ws?.readyState === 1) {
      if (["roll", "ready"].includes(op)) {
        if (pendingTurn) return;
        pendingTurn = op;
        controls(player(), g.board[parcel(player().pos)]);
      }
      ws.send(JSON.stringify(a));
    } else toast("正在重连");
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
  cue(op);
  const current = g;
  if (op === "roll" || (op === "ready" && player().hotelDay === g.round))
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
  if (g.sale) deadlines.push(g.sale.next);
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
        if (g.sale) finish();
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
    if (m.accepted) {
      pendingTurn = "";
      cue(m.accepted, m.g?.players[m.id]);
    }
    if (m.error) {
      pendingTurn = "";
      if (code && g && popup !== "lobby")
        controls(player(), g.board[parcel(player().pos)]);
      if (code && g && popup !== "lobby") offer();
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
    if (key) {
      resetMap = true;
      pendingTurn = "";
    }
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
    if (first || popup === "lobby") {
      seenNotice = seenResult = 0;
      seenCall = "";
    }
    if (first || popup === "lobby" || m.g.round !== g.round) {
      if (first || popup !== "tile") close();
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
  old?.close(4000);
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
  if (purchaseOpen(g, player(), serverTime())) {
    action("decline", 0, player().pos);
    return;
  }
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
    p.declined ||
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
  const initial = building && t.big && !t.lv;
  const next = building && !initial ? upgradeQuote(g, t) : 0;
  const title =
    building && t.big && !initial
      ? t.name + " · " + businesses[t.kind][0]
      : t.name;
  const copy = t.ask
    ? "系统暂持 · 保留 " +
      t.lv +
      " 级" +
      (t.big ? businesses[t.kind][0] : levels[t.lv])
    : building
      ? (t.lv === 0 ? "地皮" : t.big ? businesses[t.kind][0] : levels[t.lv]) +
        " " +
        t.lv +
        " 级 → " +
        (t.lv + 1) +
        " 级"
      : a
        ? '竞争报名剩余 <b data-time="' + a.end + '"></b>'
        : t.big
          ? "仅购买地皮 · 再次停留时选择建筑"
          : "普通住宅用地 · 报名 " + joinSeconds + " 秒";
  const label = initial
    ? "选择建筑"
    : building
      ? buildCost(p, t) < cost(t)
        ? "用券 / 升级"
        : "升级"
      : a
        ? "竞争购买"
        : t.big
          ? t.ask
            ? "购买建筑"
            : "购买地皮"
          : "购买";
  const change =
    building && !initial
      ? '<div class="change">' +
        (t.big ? "落点费" : "整街租金") +
        " " +
        money(rent(t, g)) +
        " → " +
        money(next) +
        "</div>"
      : "";
  const art =
    building && !initial
      ? t.big
        ? String(t.kind + 2)
        : "villa" + t.d + (t.lv + 1)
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
      btn("取消", "pass") +
      btn(
        label,
        initial ? "construct" : building ? "build" : "buy",
        "gold",
        short,
      ) +
      "</div>",
  );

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
    return btn(
      (sale
        ? "竞争购买 "
        : t.ask
          ? "购买建筑 "
          : t.big
            ? "购买地皮 "
            : "买地 ") + fmt(salePrice(g, t)),
      "buy",
      "gold",
      p.cash < salePrice(g, t),
    );
  }
  if (upgradeOpen(g, p))
    return btn(
      (t.big && !t.lv ? "首次建设 " : "升级 ") +
        buildCost(p, t) +
        (buildCost(p, t) < cost(t) ? " 起" : ""),
      t.big && !t.lv ? "construct" : "build",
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
      ? ""
      : t.owner < 0 && salePrice(g, t)
        ? "停留可购买，竞争报名 " + joinSeconds + " 秒"
        : "");
  const hotel = p.hotelDay === g.round;
  const waiting = !!pendingTurn || inMotion();
  const blocked = purchaseOpen(g, p, serverTime()) && !p.declined;
  let main = "",
    extras = "";
  if (g.over) main = btn("查看排名", "result", "gold");
  else if (g.sale) main = btn("正在拍卖", "busy", "", true);
  else if (a?.phase === "bid" && inside && a.offers[me] == null)
    main = btn("提交暗标", "auction", "gold");
  else if (p.ready) {
    label = "今日行动结束";
    hint = finished + " / " + g.players.length + " 人已结束";
    main =
      code &&
      !seconds &&
      host === me &&
      seats.every((s, i) => !s.online || g.players[i].ready) &&
      !Object.keys(g.auctions).length
        ? btn("跳过离线玩家", "skip", "gold")
        : btn(
            (!code || finished === g.players.length
              ? "结算中 · "
              : "等待其他玩家 · ") +
              finished +
              "/" +
              g.players.length,
            "busy",
            "",
            true,
          );
  } else if (waiting)
    main = btn(
      pendingTurn === "ready" ? "等待结算" : inMotion() ? "移动中…" : "掷骰中…",
      "busy",
      "",
      true,
    );
  else if (p.project != null) main = btn("免费建设", "project", "gold");
  else if (p.rentDue) main = btn("处理过路费", "rent", "gold");
  else if (p.remaining) {
    label = (offices[p.visit] || "导航") + " · 还剩 " + p.remaining + " 步";
    if (p.visit === "navigate") main = btn("选择方向", "navigate", "gold");
    else {
      extras = btn("办理业务", p.visit);
      main = btn("继续前进", "resume:" + p.pos, "gold");
    }
  } else {
    if (canTurn && !hotel)
      extras = btn(
        p.direction == null
          ? icon("compass") + "选择方向"
          : arrow(p.pos, p.direction) + " 已选",
        "turn",
      );
    if (!p.roll && !hotel) {
      main = btn(
        '<span class="die"><i></i><i></i><i></i><i></i><i></i></span>掷骰子' +
          (p.bonus ? " +" + p.bonus : ""),
        "roll",
        "gold roll",
      );
    } else {
      if (p.visit)
        extras += btn(
          p.visit === "insurance" ? "投保" : offices[p.visit],
          p.visit,
        );
      if (!blocked && !hotel) extras += choices(p);
      main = btn(
        icon("check") + "结束回合",
        "ready",
        remind ? "ok pulse" : "ok",
        blocked,
      );
      if (blocked) hint = "请先购买或取消，再结束回合";
      else if (p.declined && !p.managed) hint = "已取消提示，仍可从底栏购买";
    }
  }
  if (p.jobs?.length)
    hint +=
      " · 施工 " +
      p.jobs
        .map((d) => (d <= g.round ? "等待目标" : d - g.round + " 天"))
        .join(" / ");
  const bag = btn(
    icon("bag") + "道具 <b>" + p.cards.reduce((a, b) => a + b, 0) + "</b>",
    "items",
    "",
    waiting ||
      p.ready ||
      g.over ||
      !!p.rentDue ||
      p.project != null ||
      !!g.sale,
  );
  const row =
    '<div class="extras">' +
    extras +
    "</div>" +
    bag +
    '<div class="primary">' +
    main +
    "</div>";
  if (!p.roll && p.nav) hint = "导航生效 · 下个途经路口可选方向";
  if (!p.roll && p.turtle === g.round) hint = "乌龟卡 · 今天只走 1 步";
  else if (!p.roll && p.slow) hint = "交通管制 · 下次移动 −2 步";
  if (inside || (a && a.phase === "join"))
    hint =
      (a.phase === "join"
        ? "竞争报名"
        : a.phase === "prepare"
          ? "竞价准备"
          : "暗标") +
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
  if (hotel && !p.ready) {
    label = "酒店住宿 · 今日休息";
    hint = "可用非移动道具 · 第 " + (g.round + 1) + " 天恢复行动";
  }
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
      (hotel ? icon("bed") : icon("pin")) +
      label +
      "</b><small>" +
      hint +
      "</small>" +
      '</section><div class="turnBar">' +
      row +
      "</div>",
  );
  getBag();
  $("#controls").classList.toggle(
    "lastPlayer",
    !!remind && finished === g.players.length - 1,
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
    a = g.auctions[sel];
  const active =
    parcel(p.pos) === sel &&
    !p.remaining &&
    !p.rentDue &&
    !p.ready &&
    !g.over &&
    !inMotion();
  const expanded =
    dlg.dataset.page === "tile"
      ? Array.from(
          dlg.querySelectorAll("details[open]"),
          (el) => el.dataset.fold,
        )
      : [];
  const top = dlg.scrollTop;
  let body = inspect(g, t, p);
  if (a)
    body +=
      '<p class="conditions">' +
      { join: "报名", prepare: "竞价准备", bid: "暗标" }[a.phase] +
      " · " +
      a.members.length +
      ' 人 · <b data-time="' +
      a.end +
      '"></b></p>';
  if (active && (purchaseOpen(g, p, serverTime()) || upgradeOpen(g, p)))
    body += '<div class="deedActions">' + choices(p) + "</div>";
  panel(
    icon(t.price ? "book" : "pin") + (t.price ? "地产档案" : "地点详情"),
    body,
  );
  for (const el of dlg.querySelectorAll("details"))
    el.open = expanded.includes(el.dataset.fold);
  dlg.scrollTop = top;
  clock();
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
  html("#mode", code ? "房间 " + code : "单人 · 选角色");
  $("#mode").disabled =
    !!code || !!p.roll || g.round !== 1 || g.over || !!g.sale;
  if (!code && $("#mode").disabled) html("#mode", "单人试玩");
  html("#friends", icon("friends") + (code ? "房间信息" : "好友联机"));
  const fresh = resetMap;
  updateMap(g, me, resetMap);
  resetMap = false;
  calendar(g, p);
  dayChange(g, p, fresh, arrivalDelay());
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
  dashboard(g, p, code, seats);
  feedback(g, p, fresh, arrivalDelay(), playerPoint);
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
  salePanel();
  opening(g, p);
  clock();
  if (p.project != null && popup !== "project") open("project");
  else if (popup === "project" && p.project == null) close();
  else if (popup === "project") buildingPanel(p, true);
  if (g.sale) {
    close();
    receipt.close();
    return;
  }
  if (g.over && !["paper", "news"].includes(popup)) open("result");
  else if (
    popup === "market" ||
    popup === "stock" ||
    popup === "insurance" ||
    popup === "tile" ||
    popup === "bank" ||
    popup === "news" ||
    popup === "portfolio"
  )
    refresh();
  showReceipts();
}
let seenResult = 0,
  seenNotice = 0,
  seenCall = "";
function salePanel() {
  const el = $("#publicSale"),
    s = g.sale;
  document.body.classList.toggle("selling", !!s);
  el.hidden = !s;
  el.classList.toggle("preparing", !!s?.preparing);
  const r = g.saleResult;
  if (r && r.id !== seenResult) {
    seenResult = r.id;
    play("hammer");
    const badge =
      r.leader == null || !eligible(r, me)
        ? ""
        : r.leader === me
          ? "中标 · "
          : "未中标 · ";
    toast(badge + r.result);
  }
  if (!s) {
    if (g.saleNotice?.day === g.round && g.saleNotice.id !== seenNotice) {
      seenNotice = g.saleNotice.id;
      toast(g.saleNotice.message);
    }
    return;
  }
  const p = player(),
    t = g.board[s.site],
    can = eligible(s, me),
    leading = s.leader === me;
  if (s.preparing) {
    el.innerHTML =
      "<small>公开拍卖 · " +
      sources[s.source] +
      "</small><h3>" +
      t.name +
      '</h3>即将开拍 · <b data-time="' +
      s.next +
      '"></b>';
    return;
  }
  const call = s.id + "/" + s.high + "/" + s.calls;
  if (call !== seenCall) {
    if (s.calls) play("hammer");
    else if (s.high) play("money");
    seenCall = call;
  }
  const price = minimum(s),
    cash = p.cash - locked(g, p);
  const saved = el.dataset.id === String(s.id) ? $("#publicPrice")?.value : "";
  const typing = document.activeElement?.id === "publicPrice";
  el.dataset.id = s.id;
  const owner = esc(g.players[s.owner].name);
  const submit = (label, v) => btn(label, "raisePublic:" + v, "", cash < v);
  const bid = !can
    ? "原业主仅旁观"
    : leading
      ? "当前领先 · 已预留 " + money(s.high)
      : s.passed.includes(me)
        ? "已放弃本栋竞拍"
        : '<div class="bidRow">' +
          (s.high ? "" : submit("底价", price)) +
          [100, 500, 1000]
            .map((n) => submit("+" + n, (s.high || s.base) + n))
            .join("") +
          '</div><div class="bidRow"><input type="number" aria-label="自定义报价" id="publicPrice" min="' +
          price +
          '" max="' +
          cash +
          '" placeholder="最低 ' +
          price +
          '">' +
          btn("报价", "raisePublic:custom", "gold", cash < price) +
          btn("放弃", "drop") +
          "</div>";
  el.innerHTML = `<small>公开拍卖 · ${sources[s.source]}</small><h3>${t.name} · ${t.big ? businesses[t.kind][0] : levels[t.lv]} ${t.lv} 级</h3>
 <p>${s.seized ? "系统持有 · " + owner + " 获补偿 " + s.base + "，款付系统" : "业主 " + owner + " 获全部成交款"}<br>估值 ${fmt(s.value)} · 起拍 ${fmt(s.base)}</p>
 <div class="high">${s.high ? esc(g.players[s.leader].name) + " 领先" : "等待首价"}<strong>${money(s.high || s.base)}</strong></div>
 <p>${["等待叫价", "一次", "两次"][s.calls]} · <b data-time="${s.next}"></b> 后${s.calls === 2 ? "三次落槌" : "叫价"}<br>可用现金 ${fmt(cash)} · 最低报价 ${fmt(price)}</p>${bid}`;
  if ($("#publicPrice")) {
    $("#publicPrice").value = saved || "";
    if (typing) $("#publicPrice").focus();
  }
  clock();
}
let warnedRound = "";
function clock() {
  const urgent = !!(
    code &&
    seconds &&
    g &&
    !g.sale &&
    !g.over &&
    !player()?.ready &&
    until > Date.now() &&
    until - Date.now() <= 5000
  );
  $("#controls").classList.toggle("urgent", urgent);
  if (urgent && warnedRound !== code + "/" + g.round) {
    warnedRound = code + "/" + g.round;
    if (enabled("guides")) play("item");
  }

  for (const el of document.querySelectorAll("[data-time]"))
    el.textContent =
      (Math.max(0, +el.dataset.time - serverTime()) / 1000).toFixed(1) + " 秒";

  const end = $("#offer [data-time]")?.dataset.time;
  if (end && +end <= serverTime()) $("#offer").hidden = true;
  if ($("#clock"))
    $("#clock").textContent = g.sale
      ? "拍卖中"
      : code && seconds
        ? (grace ? "落点 " : "") +
          Math.max(0, Math.ceil((until - Date.now()) / 1000)) +
          " s"
        : "不限时";
}
setInterval(() => {
  clock();
  if (
    !g ||
    !player() ||
    (code && !ws) ||
    inMotion() ||
    player().project != null ||
    player().rentDue ||
    player().visit ||
    Object.keys(g.auctions).length
  )
    return;
  if ((!dlg.open || popup === "result") && paperReady(g)) open("paper");
}, 250);
function close() {
  popup = "";
  dlg.close();
}
function open(type, k) {
  hidePeek();
  if (k != null) sel = k;
  if (popup !== type) dlg.scrollTop = 0;
  popup = type;
  refresh();
  if (!dlg.open) dlg.showModal();
}
function panel(title, body, lock = false) {
  const expanded =
    dlg.dataset.page === popup && dlg.querySelector(".companyStory[open]");
  dlg.dataset.page = popup;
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
  if (expanded && dlg.querySelector(".companyStory"))
    dlg.querySelector(".companyStory").open = true;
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
            ? '<small class="ordered">' +
              (p.orders[key(i)] > 0 ? "买" : "卖") +
              Math.abs(p.orders[key(i)]) +
              " 份</small>"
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
  const quota = stock ? null : factoryQuota(g, p);
  const full = quota?.free === 0;
  const meter =
    !stock && enabled
      ? `<div class="quota"><b>${p.remaining ? "途经" : "停留"} · 已用 ${quota.used}/${quota.limit} 份</b><span>${Array.from({ length: quota.limit }, (_, i) => '<i class="' + (i < quota.used ? "used" : "") + '"></i>').join("")}</span>剩余 ${quota.free} 份（${quota.free * 5}%）</div>`
      : "";
  const trade = !enabled
    ? "<p class='muted'>仅供查看 · 经过或停在" +
      offices[type] +
      "时可买卖。</p>"
    : meter +
      '<div class="trade">' +
      btn("−", "order:" + (n - 1), "", n <= -own || (full && n <= 0)) +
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
        (full && n >= 0) || n >= free || (n >= 0 && f.price > avail),
      ) +
      "</div><p class='muted'>加减即下单，调回 0 撤单。卖出扣 5%，轮末成交。" +
      (stock ? "" : "各厂买卖共用额度。") +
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
      "</b><div>持有 " +
      own +
      " 份　可购 " +
      free +
      " 份　每份 " +
      money(f.price) +
      "</div></div>" +
      trade +
      (stock
        ? '<div class="detail">' + detail + "</div>"
        : '<details class="companyStory"><summary>经营与周报 · ' +
          (f.weekly
            ? f.weekly.reason + " " + f.weekly.percent + "%"
            : "等待首周结算") +
          "</summary>" +
          detail +
          "</details>") +
      '<div class="visitFooter">' +
      visitFooter(p, type) +
      "</div>",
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
    "<p>周利率 " +
      tuning.bankRate * 100 +
      "% · 按日末余额平均计息 · 每周自动复利<br>下一结息日为第 " +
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
function buildingPanel(p, free) {
  const t = g.board[free ? p.project : parcel(p.pos)];
  if (!t || (!free && !upgradeOpen(g, p))) return close();
  panel(
    t.name + " · " + (free ? "免费竣工" : "首次建设"),
    "<p>" +
      (free
        ? "建筑公司代建，无需支付费用。"
        : "建设费 " + money(cost(t)) + "，建设券可在付款时使用。") +
      " 选择后确认开业。</p>" +
      '<div class="kinds">' +
      businesses
        .map(([name, fees, what], i) =>
          btn(
            "<b>" +
              name +
              " · " +
              fees[0] +
              "</b><small>" +
              what +
              " " +
              service(i, 1).info +
              "</small>",
            (free ? "complete:" : "build:") + i,
            "",
            !free && p.cash < buildCost(p, t),
          ),
        )
        .join("") +
      "</div><p class='muted'>金额为一级访客标准费用。业主免服务费，商场和研究所仍扣运营成本。</p>",
    free,
  );
}
function picker(current, inRoom) {
  const r = roles[current];
  return (
    '<div class="wardrobe"><div class="star" style="--tone:' +
    r.color +
    '"><canvas data-art="actor' +
    current +
    '"></canvas><b>' +
    r.name +
    "</b><small>" +
    r.job +
    '</small></div><div class="roleGrid">' +
    roles
      .map((role, i) => {
        const taken = inRoom && seats.some((q, j) => j !== me && q.role === i);
        return btn(
          '<canvas data-art="hero' +
            i +
            '"></canvas>' +
            role.name +
            "<small>" +
            (taken ? "已选用" : i === current ? "已选择" : "") +
            "</small>",
          "role:" + i,
          i === current ? "picked" : "",
          taken,
        );
      })
      .join("") +
    '</div></div><p class="quote">「' +
    r.line +
    "」</p>"
  );
}
function refresh() {
  let p = player(),
    off = p?.ready || g.over || (code && grace);
  if (["construct", "project"].includes(popup))
    buildingPanel(p, popup === "project");
  if (["market", "stock"].includes(popup)) marketPanel(p, popup, off);
  if (popup === "bank") bankPanel(p, off);
  if (popup === "insurance") {
    panel(
      "海湾保险 · 强制投保",
      "<p>掷一枚保险骰，每点保障 " +
        rules.insuranceDays +
        " 天，每天 " +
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
  if (popup === "motion")
    panel("动态效果", preferences(!code && !ws && !g.over, diceGranted));
  if (popup === "items") {
    panel("我的道具", inventory(g, p, btn));
    readBag();
  }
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
      amount = build ? cost(t) : salePrice(g, t),
      initial = build && payKind.kind != null,
      coupon = cards[build ? "building_coupon" : "buy_coupon"],
      hasCoupon = !p.active && p.cards[coupon] > 0;
    if (build ? !upgradeOpen(g, p) : !purchaseOpen(g, p, serverTime()))
      return close();
    panel(
      t.name +
        (initial
          ? " · 建造" + businesses[payKind.kind][0]
          : build
            ? " · 升级"
            : " · 购地"),
      (initial ? "<p>确认后建成一级建筑。以后更换业态需要改建卡。</p>" : "") +
        (hasCoupon
          ? "<p>" +
            deck[coupon].description +
            "</p>" +
            btn(
              build
                ? "建设券 · 支付 " + money(discount(amount))
                : "使用补贴卡 · 先付 " + money(amount),
              "confirmPay:1",
              "gold full",
              p.cash < (build ? discount(amount) : amount),
            )
          : "") +
        btn(
          (hasCoupon ? "不用券 · 支付 " : "确认建设 · 支付 ") + money(amount),
          "confirmPay:0",
          hasCoupon ? "full" : "gold full",
          p.cash < amount,
        ) +
        (initial ? btn("重新选择", "construct", "full") : ""),
    );
  }
  if (popup === "portfolio") panel("资产明细", portfolio(g, g.players[sel]));
  if (popup === "paper") panel("海湾周报", newspaper(g, p, false));
  if (popup === "news")
    panel(
      g.paper ? "海湾周报 · 快讯" : "海湾快讯",
      newspaper(g, p, true) +
        '<div class="feed">' +
        report(g, p, true) +
        "</div>",
    );
  if (popup === "help")
    panel(
      "玩法指南",
      btn("动态效果与调试", "motion", "full") +
        (!code && g.round === 1 && !p.roll
          ? btn("选择角色", "mode", "full")
          : "") +
        "<h3>每天一回合 · 按净资产排名</h3><p>每周结算后展示海湾周报，开局前 12 周每人每周获得 1,000 元现金补贴。竞拍有 5 秒准备期，之后正式计时。</p><p>所有人同步行动。停在岔路可直接点击路面箭头选方向，途中随机。环路连接两条近道和海湾休闲路。准确停在礼盒上可领道具。开局选择北岸环路，用遥控骰走 5 步到国际中心。选北湾近道走 5 步则途经工厂交易所，再到命运格。拖动、滚轮、点小地图或排行头像查看位置，空格回到自己。悬停看详情，点击排行金额查看资产明细，左上角切换精简、租金与资产地图。按住 Tab 临时看租金，点地产查看档案和街道。资产地图标出住宅业主和地价。</p><h3>买地与收租</h3><p>落脚弹出提示，先购买或取消才能手动结束，取消后仍能从底栏购买。点击购买立即扣底价，" +
        joinSeconds +
        " 秒内有对手报名则暗标 " +
        bidSeconds +
        " 秒，落选全退。准备后仍需处理暗标。产权确认前免租，之后踩地即时支付本格全租和同街同主其他地块半租。</p><p>沿道路行走，点击路旁地块查看详情。地皮上的头像代表业主。普通住宅地从空地起收租，最高五级。大型地产临街两格，购地不选建筑。再次停在任一格可选业态并首次建设，开业前免费，最高五级，改建需使用改建卡。暂允许负现金。</p><h3>公共拍卖</h3><p>命运或拍卖卡可让已建房产进入日末拍卖。公开报价至少加 100 元，每次出价重置叫价，连续三次无人加价后成交。强制拍卖款给原主，征收先补偿原主一半估值，成交款给系统。</p><h3>投资与联机</h3><p>经过交易所用存款买卖工厂或股票，每份 5%。工厂交易所途经限 2 份，停留限 4 份，跨厂买卖合计。工厂每天经营，每 7 天分红和重估，连续亏损存在破产风险。银行按日均存款每周结息 " +
        tuning.bankRate * 100 +
        "%。东南路口办理银行业务。停在海湾保险必须投保。金融设施不影响同格住宅业务。净资产扣除应还贷款。单人局有三位电脑对手，联机可选倒计时，超时自动掷骰。</p>" +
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
    const winner = [...g.players].sort((a, b) => worth(g, b) - worth(g, a))[0];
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
      '<div class="champion">' +
        icon("crown") +
        '<canvas data-art="actor' +
        winner.role +
        '"></canvas><b>' +
        esc(winner.name) +
        " · 净资产第一</b></div>" +
        $("#ranks .list").innerHTML +
        '<div class="detail"><b>我的资产</b><br>' +
        Object.entries(balances(g, p))
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => k + " " + money(v))
          .join("　") +
        "</div>" +
        (g.paper ? btn("查看海湾周报", "news", "full") : "") +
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
  if (popup === "characters")
    panel(
      "选择你的角色",
      picker(soloRole, false) + btn("进入棋盘", "close", "gold full"),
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
        (popup === "lobby" ? picker(seats[me].role, true) : "") +
        seats
          .map(
            (s, i) =>
              "<p>" +
              esc(s.name) +
              " · " +
              roles[s.role].name +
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
                seats.length < 2 ||
                  seats.some((s, i) => !s.online || (i !== me && !s.ready)),
              )
            : btn(seats[me].ready ? "取消准备" : "准备", "prepare", "ok full")
          : "") +
        btn("退出房间", "leave", "full"),
      popup === "lobby",
    );
}
$("#motionButton").addEventListener("click", () => {
  $("#audioControls").hidePopover();
  open("motion");
});
dlg.addEventListener("submit", (e) => {
  if (e.target.id !== "debugDice") return;
  e.preventDefault();
  if (
    code ||
    ws ||
    g.over ||
    diceGranted ||
    popup !== "motion" ||
    !$("#debugEnable").checked
  )
    return;
  if ($("#passphrase").value.trim().toUpperCase() !== "DICE99") {
    $("#debugDice small").textContent = "密令不正确";
    return;
  }
  diceGranted = true;
  give(player(), cards.remote_dice, 99);
  close();
  render();
  if (!enabled("items")) toast("已领取 99 枚遥控骰 · 本局有效");
});
function click(e) {
  if (e.target.closest("#debugDice")) return;
  const el = e.target.closest("button");
  if (!el) {
    const r = e.target.closest("[data-focus]");
    if (r) camera("focus", +r.dataset.focus);
    return;
  }
  const [cmd, arg] = (el.dataset.cmd || el.id).split(":"),
    n = Number(arg);
  hidePeek();
  if (cmd === "busy" || el.disabled) return;
  if (cmd === "introAck") {
    $("#intro").close();
    return;
  }
  if (cmd === "browse" && popup === "tile") {
    sel = n;
    tilePanel();
    dlg.scrollTop = 0;
    return;
  }
  if (cmd === "mode") {
    open("characters");
    return;
  }
  if (cmd === "role") {
    if (code) {
      if (popup === "lobby") action("role", n);
      return;
    }
    if (g.round === 1 && !player().roll && roles[n]) {
      const old = player().role,
        other = g.players.find((q) => q.role === n);
      if (other) {
        other.role = old;
        other.name = roles[old].name;
      }
      player().role = soloRole = n;
      player().name = roles[n].name;
      try {
        localStorage.setItem("seaside-role", String(n));
      } catch {}
      render();
      refresh();
    }
    return;
  }
  if (cmd === "complete") {
    action("complete", n, player().project);
    return;
  }
  if (cmd === "raisePublic" || cmd === "drop") {
    const value = arg === "custom" ? Number($("#publicPrice").value) : n;
    return action(cmd, value, g.sale?.id);
  }
  if (el.closest(".primary")) {
    const now = performance.now();
    if (now - lastTurn < 360 && lastTurn) return;
    lastTurn = now;
  }
  if (cmd === "fold") {
    const folded = $("#" + arg).classList.toggle("folded");
    el.setAttribute("aria-expanded", String(!folded));
    return;
  }
  if (cmd === "labels" || cmd === "radar") {
    camera(cmd);
    return;
  }
  if (cmd === "locate") {
    close();
    camera("focus", n);
    return;
  }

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
    (cmd === "build" && arg != null) ||
    ((cmd === "build" || cmd === "buy") &&
      !player().active &&
      player().cards[cards[cmd === "build" ? "building_coupon" : "buy_coupon"]])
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
  else if (cmd === "close") {
    if (g.over && ["paper", "news"].includes(popup)) open("result");
    else close();
  } else if (cmd === "friends")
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
dlg.addEventListener("click", (e) => {
  if (popup !== "tile" || e.target !== dlg) return;
  const rect = dlg.getBoundingClientRect();
  if (
    e.clientX < rect.left ||
    e.clientX > rect.right ||
    e.clientY < rect.top ||
    e.clientY > rect.bottom
  )
    close();
});
dlg.addEventListener("cancel", (e) => {
  if (g.over && ["paper", "news"].includes(popup)) {
    e.preventDefault();
    open("result");
    return;
  }
  if (["lobby", "result", "navigate", "rent", "project"].includes(popup))
    e.preventDefault();
  else popup = "";
});
html("#labels", icon("layers") + "<b>精简地图</b>");
html("#radar", icon("map") + "小地图" + icon("down"));
html("#help", icon("help") + "玩法");
$("#city").addEventListener("chooseExit", (e) => action("direction", e.detail));
$("#city").addEventListener("inspect", (e) => {
  open("tile", e.detail);
});
document.addEventListener("keydown", (e) => {
  if (
    !dlg.open &&
    !$("#intro").open &&
    !receipt.open &&
    e.code === "Space" &&
    !e.target.closest("button,input,select")
  ) {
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
