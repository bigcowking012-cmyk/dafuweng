import { initPanels, syncPanels, closePanels } from "./drawers.js";
import { businessName } from "./city.js";
import {
  pack,
  unpack,
  resume,
  slots,
  slot,
  storeSave,
  seat,
  keepSeat,
  recentRoom,
} from "./saves.js";
import { readWeek } from "./notices.js";
import { readCards, receiptPending } from "./bulletins.js";
import { feeRange } from "./city.js";
import { models, chargeSteps, powered, adjusted } from "./gear.js";
import { driver } from "./vehicles.js";
import { garage, pickOne, kindChoices } from "./panels.js";
import { resting, stateName } from "./stays.js";
import { dropHint } from "./road-items.js";
import { archive, resetCards, eventBar } from "./bulletins.js";
import { asFacility } from "./inspection.js";
import { panorama, bay } from "./event-art.js";
import { landmarkId } from "./landmarks.js";
import { foldPaper } from "./feedback.js";
import {
  cause,
  opening,
  newspaper,
  dayChange,
  paperReady,
  paperRead,
  duePaper,
  protect,
  release,
  syncGuard,
  continueHint,
} from "./notices.js";
import { inspect, upgradeQuote } from "./inspection.js";
import { preferences, enabled } from "./motion.js";
import { feedback, readBag, getBag } from "./feedback.js";
import { roles } from "./roles.js";
import { stockError, stockFeeText, factoryLimit } from "./economy.js";
import { post, factorySellRate } from "./ledger.js";
import { play, rustle } from "./sound.js";
import { eligible, minimum, sources } from "./auction.js";
import { give, cards, deck, movement, discount } from "./deck.js";
import {
  inventory,
  itemDetails,
  storefront,
  selectCard,
  announce,
} from "./panels.js";
import {
  bindFinance,
  financePanel,
  financePage,
  dismissDetails,
  financeClick,
  beginFinance,
  financeAck,
  mandatory,
} from "./finance-ui.js";
import { tuning } from "./industry.js";
let site = null,
  payKind = null;
import { rules } from "./visits.js";
import {
  cityFor,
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
  baseCost,
  tiles,
  exits,
  arrow,
  signpost,
} from "./city.js";
import {
  playerPoint,
  dropPoint,
  pickupTiming,
  arrivalDelay,
  updateMap,
  anyoneMoving,
  camera,
  refreshMap,
  inMotion,
} from "./map.js";
let extra = 0,
  activeAuction = "",
  offset = 0;
import {
  buyRebate,
  nightReached,
  bankPending,
  officePending,
  buildCost,
  propertyPending,
  purchaseOpen,
  upgradeOpen,
  defaultDays,
  maxPlayers,
  extensionDays,
  joinSeconds,
  bidSeconds,
  game,
  extend,
  finishStories,
  act,
  bot,
  settle,
  expire,
  locked,
  worth,
  balances,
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
const player = () => g?.players[me],
  dlg = $("#dialog");
let notice,
  bagIndex = -1,
  bagFilter = "全部";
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
let lastVisit = "",
  roomLimit = defaultDays;
let diceGranted = false;
let soloRole = 0,
  soloCount = 4,
  roomCapacity = maxPlayers,
  chosenCount = 4;
function seatPicker(online = false, count = soloCount) {
  return `<label class="seatPicker">${online ? "房间上限" : "参战人数"}<select id="${online ? "roomCapacity" : "soloCount"}">${Array.from(
    { length: maxPlayers },
    (_, i) => i + 1,
  )
    .slice(online ? 1 : 0)
    .map(
      (n) =>
        `<option value="${n}" ${n === count ? "selected" : ""}>${online ? n + " 人" : n === 1 ? "仅自己 · 测试" : n + " 人 · 我与 " + (n - 1) + " 位电脑对手"}</option>`,
    )
    .join("")}</select></label>`;
}
try {
  const saved = Number(localStorage.getItem("seaside-role"));
  if (Number.isInteger(saved) && roles[saved]) soloRole = saved;
} catch {}
let soloMap = "bay",
  roomMap = "bay";
function mapPicker(value) {
  return `<fieldset class="mapPicker"><legend>选择城市</legend>${[
    ["bay", "晴港", "碧海沙滩 · 从商务区出发"],
    ["maple", "枫桥", "两岸三渡 · 从月洞桥出发"],
  ]
    .map(
      ([id, title, sub]) =>
        `<label><input type="radio" name="town" value="${id}" ${id === value ? "checked" : ""}><span><b>${title}市</b><small>${sub}</small></span></label>`,
    )
    .join("")}</fieldset>`;
}
const town = () => $("#dialog [name=town]:checked")?.value || soloMap;
let welcoming = false;
let autoActive = false,
  autoFailed = false,
  lastWrite = "",
  replaceOnPlay = true;
let pausedDay = 0,
  roomError = false,
  askSave = null;
function currentSave() {
  return pack(g, {
    diceGranted,
    soloAck,
    seen: readCards(),
    paper: readWeek(),
  });
}
function autoSave(first = false) {
  if (code || !g || (!autoActive && !first)) return;
  autoActive = true;
  try {
    const old = slot("auto");
    if (!first && old !== lastWrite) return;
    if (old && old !== lastWrite) unpack(old);
    if (replaceOnPlay && old) storeSave("backup", old);
    replaceOnPlay = false;
    const raw = currentSave();
    storeSave("auto", raw);
    lastWrite = raw;
    autoFailed = false;
  } catch {
    if (!autoFailed) toast("无法自动保存，请检查旧档或导出当前进度。");
    autoFailed = true;
  }
}
window.addEventListener("pagehide", () => autoSave());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) autoSave();
});
document.addEventListener("readStory", () => autoSave());
function restoreSolo(raw) {
  const saved = resume(raw);
  const old = {
    g,
    ui: { diceGranted, soloAck, seen: readCards(), paper: readWeek() },
  };
  try {
    if (autoActive) storeSave("backup", currentSave());
    else if (slot("auto") && slot("auto") !== raw) {
      unpack(slot("auto"));
      storeSave("backup", slot("auto"));
    }
  } catch {
    if (autoActive)
      return toast("备份当前进度失败，请先导出当前局并释放浏览器空间。");
  }
  askSave = null;
  try {
    solo(saved.g.limit, saved.g.mapId, saved);
  } catch {
    solo(old.g.limit, old.g.mapId, old);
    throw Error("无法还原存档，已返回原来的游戏。");
  }
  replaceOnPlay = false;
  autoSave(true);
  if (!autoFailed)
    toast("已回到" + cityFor(g).name + "市 · 第 " + g.round + " 天");
}
const slotNames = {
  auto: "自动存档",
  1: "存档一",
  2: "存档二",
  3: "存档三",
  backup: "上次切换前",
};
function saveLine(id, raw) {
  const manual = Number(id) > 0 && !welcoming,
    label = slotNames[id] || "导入文件";
  let body = "",
    readable = false;
  if (raw) {
    try {
      const { g: state, at } = unpack(raw),
        hero = state.players[0];
      readable = true;
      body = `<canvas data-art="hero${hero.role}"></canvas><div><strong>${label} · ${cityFor(state).name}市 · 第 ${state.round} 天${state.over ? " · 已结算" : ""}</strong><small>${esc(hero.name)}　净资产 ${money(worth(state, hero))}　${new Date(at).toLocaleString("zh-CN", { hour12: false })}</small></div>`;
    } catch (e) {
      body = `<div><b>${label}</b><small>${esc(e.message)}</small></div>`;
    }
  } else body = `<div><b>${label}</b><small>空档位</small></div>`;
  return `<div class="saveLine ${id === "auto" ? "auto" : ""}">${body}<section class="saveButtons">${readable ? btn(id === "auto" ? "继续" : "读取", "loadSlot:" + id, id === "auto" ? "gold" : "ok") : ""}${manual ? btn(raw ? "覆盖" : "保存", "writeSlot:" + id) : ""}${raw ? btn("删除", "eraseSlot:" + id, "erase") : ""}</section></div>`;
}
function showSaves() {
  const welcome = welcoming && !autoActive;
  if (askSave) {
    const { title, hint } = askSave;
    return panel(
      title,
      `<p>${hint}</p><div class="saveFoot">${btn("取消", "saves")}${btn("确认", "confirmSave", "gold")}</div>`,
    );
  }
  let rows = "";
  try {
    for (const id of slots) {
      const raw = slot(id);
      if (raw || (!welcome && Number(id) > 0)) rows += saveLine(id, raw);
    }
  } catch {
    rows = "<p>浏览器不允许本地存档。你仍可将当前进度导出到文件。</p>";
  }
  const recent = location.protocol !== "file:" && recentRoom();
  panel(
    "存档与继续",
    `${recent ? btn("返回好友房 " + recent + " · 第 " + seat(recent).day + " 天", "returnRoom:" + recent, "ok full") : ""}${welcome ? "" : `<div class="saveHeading"><strong>当前 · ${cityFor(g).name}市　第 ${g.round} 天</strong><small>${autoFailed ? "自动保存失败，请导出文件" : "操作后自动保存。换电脑或更新离线版前，先导出文件。"}</small></div>`}${rows}<div class="saveFoot">${btn("导入文件", "importSave")}${welcome ? "" : btn("导出当前局", "exportSave")}${btn(welcome ? "开始新局" : "返回棋盘", "backBoard", "ok")}</div><small>手动存档只在此浏览器保存。读档或另开新局时，原进度会保留一份备份。</small>`,
  );
}
function ask(title, hint, fn) {
  askSave = { title, hint, fn };
  refresh();
}
function saveClick(cmd, id) {
  if (code || ws) return;
  if (cmd === "saves") {
    if (popup !== "saves") welcoming = false;
    askSave = null;
    return open("saves");
  }
  if (popup !== "saves") return;
  if (cmd === "backBoard") {
    close();
    if (g.over) open("result");
    return;
  }
  if (cmd === "importSave") return $("#saveFile").click();
  if (cmd === "exportSave") {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([currentSave()], { type: "application/json" }),
    );
    link.download =
      "海湾大亨-" + cityFor(g).name + "市-第" + g.round + "天.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    return;
  }
  try {
    if (cmd === "confirmSave") return askSave?.fn();
    const raw = slot(id),
      label = slotNames[id];
    if (cmd === "loadSlot") {
      const { g: save } = unpack(raw);
      if (!autoActive && id === "auto") return restoreSolo(raw);
      return ask(
        "读取" + label + "？",
        `将回到${cityFor(save).name}市第 ${save.round} 天。当前进度将备份到「上次切换前」。`,
        () => restoreSolo(raw),
      );
    }
    const write = cmd === "writeSlot";
    const commit = () => {
      if (slot(id) !== raw) throw Error("存档已在其他窗口改变，请重新选择。");
      storeSave(id, write ? currentSave() : null);
      askSave = null;
      refresh();
      toast(write ? "已保存至" + label : "已删除" + label);
    };
    if (write && !raw) return commit();
    ask(
      (write ? "覆盖" : "删除") + label + "？",
      write
        ? "原档位将替换为当前进度。"
        : "删除后无法恢复。正在进行的游戏不会改变。",
      commit,
    );
  } catch (e) {
    toast(
      e instanceof DOMException
        ? "保存失败，请检查浏览器空间或导出文件。"
        : e.message,
    );
  }
}
$("#saveFile").onchange = async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f || code) return;
  try {
    if (f.size > 5 * 1024 * 1024)
      throw Error("文件太大，请选择游戏导出的存档。");
    const raw = await f.text(),
      { g: save } = unpack(raw);
    if (popup !== "saves" || code) return;
    ask(
      "导入单人存档？",
      `${cityFor(save).name}市 · 第 ${save.round} 天 · ${esc(save.players[0].name)}。将备份当前进度，三个手动档位不变。`,
      () => restoreSolo(raw),
    );
  } catch (e) {
    toast(e.message);
  }
};

function solo(limit = defaultDays, mapId = soloMap, saved = null) {
  $("#startBay")?.remove();
  autoActive = false;
  replaceOnPlay = true;
  pausedDay = 0;
  roomError = false;
  activeAuction = offerSignature = "";
  $("#offer").hidden = true;
  receipt.close();
  if (saved) soloRole = saved.g.players[0].role;
  soloMap = mapId;
  interrupted = null;
  soloAck = "";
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
  if (saved) soloCount = saved.g.players.length;
  const preferred =
    mapId === "maple"
      ? [11, 12, 7, 3]
      : Array.from(
          { length: soloCount - 1 },
          (_, i) =>
            (soloRole + Math.floor(((i + 1) * roles.length) / soloCount)) %
            roles.length,
        );
  const lineup = [...new Set([soloRole, ...preferred, ...roles.keys()])].slice(
    0,
    soloCount,
  );
  g =
    saved?.g ??
    game(
      lineup.map((i) => roles[i].name),
      limit,
      lineup,
      soloMap,
    );
  for (const p of g.players.slice(1)) p.auto = true;
  close();
  if (saved) {
    diceGranted = !!saved.ui.diceGranted;
    soloAck = saved.ui.soloAck || "";
    seenResult = g.saleResult?.id || 0;
    seenNotice = g.saleNotice?.id || 0;
  }
  render(saved?.ui || {});
  if (saved && !g.over) {
    if (player().roll || player().ready || player().choice?.id === "mirror")
      runBots();
    finish();
  }
}
let pendingTurn = "",
  lastTurn = 0;
function cue(op, p = player()) {
  financeAck(op, p);
  if (op === "transfer" && popup === "bank" && p.visit !== "bank") {
    close();
    const entry = p.ledger?.find(
      (r) => r.group === "转账" && r.cash === -r.bank,
    );
    if (entry)
      toast(
        (entry.bank > 0 ? "已存入 " : "已取出 ") + money(Math.abs(entry.bank)),
      );
  }

  if (op === "build") play("build");
  if (
    ["buy", "transfer", "loan", "repay", "factoryTrade", "stockTrade"].includes(
      op,
    )
  )
    play("money");
  if (op === "buyItem" || op === "card" || (op === "roll" && p?.moveId))
    play("item");
}
let sentReceipt = "";
function confirmRead() {
  const key = player()?.landingReceipt;
  if (!key) {
    sentReceipt = "";
    return;
  }
  if (sentReceipt === key || !readCards().includes(key) || g.sale || g.over)
    return;
  sentReceipt = key;
  queueMicrotask(() => {
    if (player()?.landingReceipt === key && !g.sale && !g.over)
      action("readLanding", key);
    else sentReceipt = "";
  });
}
document.addEventListener("receiptChange", () => {
  if (!g || !player()) return;
  confirmRead();
  controls(player(), g.board[parcel(player().pos, player())]);
  if (!receiptPending()) offer();
});
function action(op, n, k, quote) {
  if (showcase) return;
  if (op === "ready" && receiptPending()) return;
  const a = { op, n, k, round: g?.round, ...quote };
  if (code) {
    if (ws?.readyState === 1) {
      if (["roll", "ready"].includes(op)) {
        if (pendingTurn) return;
        pendingTurn = op;
        controls(player(), g.board[parcel(player().pos, player())]);
      }
      ws.send(JSON.stringify(a));
    } else {
      financeAck();
      toast("正在重连");
    }
    return;
  }
  if (op === "extend" || op === "finish") {
    if (op === "extend") extend(g, g.round);
    else if (g.over) finishStories(g);
    else if (!g.limit) g.endRequested = true;
    close();
    render();
    finish();
    return;
  }
  expire(g);
  if (!act(g, player(), a)) {
    financeAck();
    render();
    finish();
    toast(
      (op === "stockTrade" && stockError(g, player(), a)) ||
        "这次操作没有成功。请检查余额和今天还能做的操作。",
    );
    return;
  }
  expire(g);
  cue(op);
  if (op === "roll" || (op === "ready" && resting(g, player()))) runBots();
  render();
  finish();
}
function runBots() {
  const current = g,
    day = g.round;
  g.players.slice(1).forEach((p, i) => {
    if (p.ready || p.roll) return;
    setTimeout(
      () => {
        if (
          g !== current ||
          code ||
          g.round !== day ||
          p.ready ||
          g.over ||
          g.sale
        )
          return;
        expire(g);
        bot(g, p);
        expire(g);
        render();
        finish();
      },
      400 + i * 530,
    );
  });
}
function finish() {
  clearTimeout(timer);
  if (code || g.over) return;
  const pending = Object.values(g.auctions);
  const deadlines = pending.map((a) => a.end);
  if (g.sale) deadlines.push(g.sale.next);
  if (g.swap) deadlines.push(g.swap.end);
  for (const p of g.players)
    if (p.choice || p.rentDue || p.navEnd)
      deadlines.push(p.choice?.end ?? p.rentDue?.end ?? p.navEnd);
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
        if (!reading()) close();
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
        capacity: roomCapacity,
        mapId: roomMap,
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
      sentReceipt = "";
      financeAck(null, null, m.error);
      if (financePage(popup)) refresh();
      pendingTurn = "";
      if (code && g && popup !== "lobby")
        controls(player(), g.board[parcel(player().pos, player())]);
      if (code && g && popup !== "lobby") offer();
      if (!code || key) {
        ws = null;
        socket.close();
        if (key && code) {
          leave();
          open("friends");
        } else if (key && !dlg.open) open("friends");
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
    roomCapacity = m.capacity ?? maxPlayers;
    roomMap = m.mapId;
    until = Date.now() + m.left;
    offset = m.now - Date.now();
    me = m.id;
    pausedDay = m.pausedDay || 0;
    roomError = !!m.saveError;
    const kept = keepSeat(code, name, m.key, m.g?.round || pausedDay, m.mapId);
    if (!m.g && pausedDay) {
      $("#offer").hidden =
        $("#publicSale").hidden =
        $("#proposal").hidden =
          true;
      document.body.classList.remove("selling");
      receipt.close();
      $("#intro").close();
    }
    history.replaceState(null, "", "?room=" + code);
    if (!m.g) {
      showcase = null;
      clearTimeout(timer);
      resetMap = true;
      open("lobby");
      return;
    }
    if (first || popup === "lobby") {
      lastVisit = activeAuction = offerSignature = "";
      seenNotice = seenResult = 0;
      seenCall = "";
    }
    if (first || popup === "lobby" || m.g.round !== g.round) {
      if (first || (popup !== "tile" && !reading())) close();
      if (first) resetMap = true;
    }
    $("#startBay")?.remove();
    g = m.g;
    render();
    if (kept === false) toast("浏览器无法保存座位，请保留此标签页。");
    else if (roomError) toast("服务器保存失败，请先保持在线。");
  };
  socket.onclose = (ev) => {
    if (ev.code === 4001 && ws === socket) {
      leave();
      toast("座位已在其他窗口恢复");
      return;
    }
    if (ws !== socket) return;
    if (code) {
      financeAck();
      toast("网络中断，正在恢复座位");
      reconnect = setTimeout(() => join(code, seat(code)?.key), 1600);
    } else {
      ws = null;
      toast("连接失败，请检查网络");
    }
  };
}
function invitation() {
  if (
    ["localhost", "[::1]", "0.0.0.0"].includes(location.hostname) ||
    /^127\./.test(location.hostname)
  )
    return "";
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set("room", code);
  return url.href;
}
async function copyInvitation() {
  const url = invitation(),
    box = $("#inviteManual");
  if (!url) {
    box.textContent =
      "房间 " +
      code +
      " · 当前是本机地址。请用朋友能访问的局域网或公网地址打开，再复制邀请。";
    return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      toast("已复制邀请链接");
      return;
    }
  } catch {}
  if (!box.isConnected) return;
  const field = document.createElement("textarea");
  field.readOnly = true;
  field.value = url;
  field.setAttribute("aria-label", "邀请链接");
  box.replaceChildren("房间 " + code + " · 请选中链接复制，手机可长按", field);
  field.focus();
  field.select();
  field.setSelectionRange(0, url.length);
  try {
    if (document.execCommand("copy")) {
      box.replaceChildren();
      toast("已复制邀请链接");
    }
  } catch {}
}
function leave() {
  clearTimeout(reconnect);
  const old = ws;
  ws = null;
  old?.close(4000);
  location.replace(location.pathname);
}
// The instant action stays in the control bar. Only the optional prompt waits
// for the local pawn, and never interrupts another player's actions.
let interrupted = null;
const awaitingPurchase = (p) =>
  propertyPending(g, p, serverTime()) ||
  bankPending(g, p, serverTime()) ||
  (purchaseOpen(g, p, serverTime()) && !p.declined);
let dismissed = "",
  offerSignature = "";
const serverTime = () => Date.now() + (code ? offset : 0);
function landingKey() {
  const p = player();
  return [code, me, g.round, p.pos, p.rolledAt, p.bankSerial].join("/");
}
function dismissOffer() {
  if (purchaseOpen(g, player(), serverTime()) || upgradeOpen(g, player())) {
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
    t = g.board[parcel(p.pos, p)],
    a = g.auctions[parcel(p.pos, p)],
    key = landingKey(),
    building = upgradeOpen(g, p);
  if (
    p.landingReceipt ||
    (building && receiptPending()) ||
    (mandatory(p, g) && !bankPending(g, p, serverTime())) ||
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
    p.net,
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
    building && t.big && !initial ? t.name + " · " + businessName(t) : t.name;
  const copy = t.ask
    ? "买下后保留 " +
      t.lv +
      " 级" +
      (t.big ? (t.lv ? businessName(t) : "大型地皮") : levels[t.lv])
    : building
      ? (t.lv === 0
          ? "地皮"
          : t.big
            ? t.lv
              ? businessName(t)
              : "大型地皮"
            : levels[t.lv]) +
        " " +
        t.lv +
        " 级 → " +
        (t.lv + 1) +
        " 级"
      : a
        ? '竞争报名剩余 <b data-time="' + a.end + '"></b>'
        : t.big
          ? "先买地，下次停在这里再选建筑"
          : "住宅用地 · " + joinSeconds + " 秒内有人抢购就竞价";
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
        (t.kind === 7 ? "存取上限" : t.big ? "访客服务费" : "整街租金") +
        " " +
        (t.kind === 7
          ? money(t.lv * 5000)
          : t.big
            ? feeRange(t)
            : money(rent(t, g))) +
        " → " +
        (t.kind === 7
          ? money((t.lv + 1) * 5000)
          : t.big
            ? feeRange({ ...t, lv: t.lv + 1 })
            : money(next)) +
        "</div>"
      : "";
  const art =
    building && !initial
      ? t.big
        ? landmarkId(t.kind, t.lv + 1)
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
      (building && baseCost(t) !== amount
        ? "原价 " + money(baseCost(t)) + " · "
        : "") +
      (building ? "建设费" : "售价") +
      " <b>" +
      money(amount) +
      "</b>　现金 " +
      money(p.cash) +
      change +
      "</div>" +
      (short
        ? '<div class="short">现金不足，还差 ' +
          money((building ? buildCost(p, t) : amount) - p.cash) +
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
let nightRound = null;
function showSky(reset = false) {
  const sky = $("#today");
  const already = !reset && nightRound === g.round;
  const night = already || (nightReached(g) && !anyoneMoving());
  nightRound = night ? g.round : null;
  if (!night || reset) sky.classList.remove("sunset");
  sky.classList.toggle("night", night);
  if (night && !already && !reset) sky.classList.add("sunset");
  sky.title = g.over
    ? "本局已结束"
    : night
      ? "已入夜，办完事后记得结束回合"
      : "白天 · 大家可以同时行动";
}
$("#city").addEventListener("allArrived", () => showSky());
$("#city").addEventListener("arrived", () => {
  if (popup === "lobby") return;
  controls(player(), g.board[parcel(player().pos, player())]);
  offer();
  visitPrompt();
});

function choices(p) {
  const t = g.board[parcel(p.pos, p)],
    sale = g.auctions[parcel(p.pos, p)];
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
  const a = g.auctions[parcel(p.pos, p)],
    inside = a?.members.includes(me);
  const finished = g.players.filter((q) => q.ready).length,
    remind = code && !g.over && !p.ready && finished * 2 > g.players.length;
  const canTurn = exits(p).length > 1 && !p.ready && !p.remaining;
  let hint =
    (receiptPending() ? "正在办理，请稍候" : esc(p.effect)) ||
    (!p.roll
      ? ""
      : t.owner < 0 && salePrice(g, t)
        ? "停留可购买，竞争报名 " + joinSeconds + " 秒"
        : "");
  const hotel = resting(g, p);
  const waiting = !!pendingTurn || inMotion();
  const blocked = awaitingPurchase(p);
  const upgradeDue = !p.declined && upgradeOpen(g, p);
  let driveToggle = "";
  let main = "",
    extras = "";
  if (g.over) main = btn("查看排名", "result", "gold");
  else if (g.sale) main = btn("正在拍卖", "busy", "", true);
  else if (a?.phase === "bid" && inside && a.offers[me] == null)
    main = btn("提交暗标", "auction", "gold");
  else if (p.ready) {
    hint = finished + " / " + g.players.length + " 人已结束";
    main =
      code &&
      !seconds &&
      host === me &&
      seats.some((s, i) => !s.online && !g.players[i].ready) &&
      seats.every((s, i) => !s.online || g.players[i].ready) &&
      !Object.keys(g.auctions).length
        ? btn(
            skipWait() ? "等重连 " + skipWait() + " 秒" : "跳过离线玩家",
            "skip",
            "gold",
            !!skipWait(),
          )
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
  else if (p.rentDue) main = btn("处理过路费", "rent", "gold");
  else if (p.remaining) {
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
      const power = powered(g, p),
        steps = chargeSteps(g, p);
      const v = power === "ebike" ? 3 : 0,
        b = power === "car" ? 0 : p.bonus;
      if (p.vehicle) {
        if (p.turtle !== g.round)
          hint =
            (steps ? "充电 +" + steps + " · " : "") +
            "预计 " +
            adjusted(g, p, (power === "car" ? 2 : 1) + v + b) +
            "～" +
            adjusted(g, p, (power === "car" ? 12 : 6) + v + b) +
            " 步";
      }
      if (p.net) extras += btn("撤网", "unnet");
      main = btn(
        '<span class="die"><i></i><i></i><i></i><i></i><i></i></span>掷骰子' +
          (b && p.turtle !== g.round ? " +" + b : ""),
        "roll",
        "gold roll",
      );
    } else {
      if (p.visit && p.visit !== "insurance" && !blocked)
        extras += btn(
          (p.visit === "bank" && p.privateBank?.name) || offices[p.visit],
          p.visit,
        );
      if (!blocked && !hotel) extras += choices(p);
      main = btn(
        icon("check") + "结束回合",
        "ready",
        remind ? "ok pulse" : "ok",
        blocked ||
          receiptPending() ||
          !!p.landingReceipt ||
          officePending(p) ||
          upgradeDue,
      );
      if (blocked || upgradeDue)
        hint = upgradeDue
          ? "请先建设、升级或取消"
          : "请先购买或取消，再结束回合";
      else if (p.declined && !p.managed)
        hint = "已取消，结束回合前还可以重新选择";
    }
  }
  if (
    t.big &&
    t.owner === p.id &&
    p.roll &&
    !waiting &&
    !p.ready &&
    !p.remaining &&
    !g.sale &&
    !g.over &&
    !blocked
  ) {
    const need = buildCost(p, t) - p.cash;
    if (t.lv === 5) hint = "已升到最高的 5 级";
    else if (t.acquired === g.round) hint = "今天刚买下，下次停在这里再建设";
    else if (t.queued) hint = "正在拍卖，暂时不能升级";
    else if (t.sealed) hint = "查封期间不能升级";
    else if (p.managed || t.changed === g.round)
      hint = "今天已办理过地产，下次停在这里再升级";
    else if (need > 0 && upgradeOpen(g, p))
      hint =
        (t.lv ? `升到 ${t.lv + 1} 级` : "首次建设") +
        "还差 " +
        money(need) +
        " 现金";
  }
  if (p.net && p.roll && !waiting && !p.ready && !p.remaining)
    extras += btn("撤网", "unnet");
  if (p.planned && !p.ready && !waiting && !g.over && !p.choice) {
    const { id, n, at } = p.planned;
    const name =
      deck[cards[id]].name +
      (id === "parity_dice" ? (n ? " · 奇" : " · 偶") : "");
    hint =
      (p.turtle === g.round && !p.roll
        ? "已选道具下次再用 · "
        : "下次移动 · ") + name;
    extras += btn("取消预用", "cancelPlan:" + at);
  }
  if (p.jobs?.length)
    hint +=
      " · 建筑公司" +
      p.jobs
        .map((d) => (d <= g.round ? "正等你有地可建" : "第 " + d + " 天交付"))
        .join(" / ");
  const bag = btn(
    icon("bag") +
      '<span class="actionName">道具</span><b>' +
      p.cards.reduce((a, b) => a + b, 0) +
      "</b>",
    "items",
    "",
    waiting || p.ready || g.over || !!p.rentDue || !!g.sale,
  );
  if (p.choice) {
    main = btn("请二选一", "answer", "gold");
    extras = "";
  }
  if (p.vehicle) {
    const reason = g.over
      ? "本局已结束"
      : hotel
        ? "休息结束后生效"
        : p.roll || p.ready
          ? "本次步数已确定，下次普通掷骰生效"
          : p.turtle === g.round
            ? "今天只能走 1 步"
            : p.planned
              ? "使用移动道具时不叠加"
              : "";
    const on = p.drive !== false;
    const info =
      p.vehicle.id === "car" ? "汽车 · 多掷 1 颗骰子" : "电瓶车 · 多走 3 步";
    driveToggle = `<div class="driveSlot" ${g.over ? 'tabindex="0" aria-describedby="driveHint"' : ""}><button aria-pressed="${on}" aria-describedby="driveHint" class="${on ? "ok" : ""}" data-cmd="drive:${on ? 0 : 1}" ${g.over ? "disabled" : ""}><span>车<span class="driveWord">辆</span> · ${on ? "开" : "关"}</span></button><div id="driveHint" role="tooltip"><b>${reason || info}</b><br>${reason ? info + "<br>" : ""}只对普通掷骰生效，使用移动道具时不叠加。</div></div>`;
  }
  const reportBtn = `<button class="paperButton ${duePaper() ? "newIssue" : ""}" data-cmd="paper" ${!g.paper ? "disabled" : ""} title="${g.paper ? "第 " + g.paper.week + " 周周报 · 第 " + (g.paper.day - 6) + "～" + g.paper.day + " 天" : "第一周结束后发行"}"><svg viewBox="0 0 24 24"><path d="M5 5h16v15H4q-2 0-2-3V8h3v10M8 9h10M8 12h4v4H8zM15 12h3m-3 4h3"/></svg><span class="actionName">周报</span></button>`;
  const row =
    reportBtn + bag + driveToggle + '<div class="primary">' + main + "</div>";
  if (!p.roll && p.nav && !p.planned)
    hint = "导航已开启，前方第一个岔口由你选路";
  if (!p.roll && p.turtle === g.round)
    hint = "乌龟卡 · 今天只走 1 步" + (p.planned ? " · 已选道具下次再用" : "");
  else if (!p.roll && p.slow && !p.planned) hint = "下次少走 2 步，至少走 1 步";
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
  if (!p.roll && p.vehicle && chargeSteps(g, p) && p.slow)
    hint += " · 充电 +" + chargeSteps(g, p);
  if (p.remaining)
    hint = mandatory(p, g)
      ? "请先在银行补足欠款"
      : (p.visit === "navigate" ? "选好方向" : "办理或跳过后") +
        "继续移动，还剩 " +
        p.remaining +
        " 步";
  if (!inMotion() && p.reward?.day === g.round)
    hint =
      (p.reward.hidden ? "礼包 · " : "捡到 · ") +
      powers[p.reward.kind] +
      " +1　" +
      hint;
  if (hotel && !p.ready) {
    hint =
      stateName(p) +
      "中，仍可使用非移动道具，第 " +
      (p.stay?.until ?? g.round + 1) +
      " 天恢复行动";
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
    '<div class="turnBar">' +
      (extras ? '<div class="extras">' + extras + "</div>" : "") +
      (hint &&
      (inside ||
        (t.big && t.owner === p.id && p.roll && !waiting) ||
        blocked ||
        p.remaining ||
        p.planned ||
        remind ||
        p.ready ||
        hotel ||
        p.vehicle ||
        p.declined ||
        p.slow ||
        p.turtle === g.round ||
        (a && a.phase === "join"))
        ? '<span class="actionHint">' + hint + "</span>"
        : "") +
      row +
      "</div>",
  );
  if (duePaper() && !p.roll && !p.rentDue && !g.sale) {
    for (const el of document.querySelectorAll(
      "#controls button:not(.paperButton)",
    ))
      el.disabled = true;
  }
  syncPanels();
  getBag();
  $("#controls").classList.toggle(
    "lastPlayer",
    !!remind && finished === g.players.length - 1,
  );
}

function auctionPanel() {
  const p = player(),
    a = g.auctions[parcel(p.pos, p)],
    t = g.board[parcel(p.pos, p)];
  if (
    !a ||
    a.phase !== "bid" ||
    !a.members.includes(me) ||
    a.offers[me] != null
  ) {
    close();
    return;
  }
  const price = a.price + extra;
  panel(
    "暗标竞价 · " + t.name,
    "<p>参与者 " +
      a.members.map((i) => esc(g.players[i].name)).join("、") +
      ' · 剩余 <b data-time="' +
      a.end +
      '"></b></p><div class="detail">你已预付底价 ' +
      money(a.price) +
      "，最多还能加 " +
      money(Math.max(0, p.cash)) +
      `<p>买到后再付 <b>${money(extra)}</b>${a.subsidies.includes(me) ? "，补贴返还 " + money(buyRebate(price)) : ""}。没买到退回预付款。</p>同价抽签，超时按底价出价。</div><div class="trade">` +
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
  if (sel >= 2000) {
    const trap = sel >= 3000,
      i = sel % 1000;
    panel(
      "路上有物品",
      trap
        ? g.traps[i]
          ? dropHint(g, i, true)
          : "障碍已清除"
        : g.boxes.includes(i)
          ? dropHint(g, i)
          : "物品已被取走",
    );
    return;
  }
  if (sel >= 1000) {
    const venue = asFacility(g.board[sel - 1000]);
    panel(icon("pin") + venue.name, inspect(g, venue, player()));
    return;
  }
  const t = g.board[sel],
    p = player(),
    a = g.auctions[sel];
  const active =
    parcel(p.pos, p) === sel &&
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
    panorama(next.won ? "won" : "refund") +
      "<h2>" +
      (next.won ? "你买到了这块地" : "这块地被别人买走了") +
      "</h2><p>" +
      esc(next.winner) +
      " 以 <b>" +
      money(next.price) +
      "</b> 购得 " +
      next.name +
      "</p><div class='detail'>" +
      (next.won
        ? "你已付底价 " +
          money(next.base) +
          "，这次再付 " +
          money(next.price - next.base) +
          (next.rebate ? "。购地补贴返还 " + money(next.rebate) : "") +
          "。实际支付 " +
          money(next.price - (next.rebate || 0))
        : money(next.base) +
          " 预付款已全额退回。" +
          (next.coupon ? "购地补贴券已退回道具栏。" : "")) +
      "</div>" +
      continueHint,
  );
  if (!receipt.open) receipt.showModal();
  protect(receipt);
}
function acknowledge() {
  if (code) sessionStorage.setItem("seenBid" + code, receipt.dataset.key);
  else {
    soloAck = receipt.dataset.key;
    autoSave();
  }
  receipt.close();
  showReceipts();
}
receipt.onclick = (e) => {
  e.stopPropagation();
  acknowledge();
};
receipt.oncancel = (e) => {
  e.preventDefault();
  acknowledge();
};

// Only hold the presentation. Server deadlines, balances and saves use the real game.
let showcase = null;
function showTransfer(fresh) {
  const el = $("#publicSale"),
    r = g.saleResult;
  if (fresh) {
    seenResult = r?.id ?? 0;
    showcase = null;
    el.classList.remove("sold");
  }
  if (showcase) return true;
  if (
    !r ||
    r.id === seenResult ||
    r.leader == null ||
    (!r.seized && r.owner === r.leader) ||
    g.board[r.site]?.owner !== r.leader
  )
    return false;
  showcase = r;
  seenResult = r.id;
  play("hammer");
  close();
  document.body.classList.add("selling");
  el.classList.remove("preparing");
  el.classList.add("sold");
  el.hidden = false;
  el.textContent = `${g.players[r.leader].name} · ${money(r.amount)} 拍下${g.board[r.site].name}`;
  // Keep the sale camera on the settled parcel even if a second lot is queued.
  updateMap({ ...g, sale: r }, me, false);
  let start;
  function visibleFrame(now) {
    if (showcase !== r) return;
    if (document.hidden || document.querySelector("dialog[open]"))
      start = undefined;
    else start ??= now;
    if (start == null || now - start < 1000)
      return requestAnimationFrame(visibleFrame);
    showcase = null;
    el.classList.remove("sold");
    render();
  }
  requestAnimationFrame(() => requestAnimationFrame(visibleFrame));
  return true;
}
function render(initial) {
  if (!code && !initial) autoSave(true);
  if (showTransfer(resetMap)) return;
  $("#saves").hidden = !!code;
  let p = player(),
    t = g.board[parcel(p.pos, p)];

  $("#mode").disabled =
    !!code || !!p.roll || g.round !== 1 || g.over || !!g.sale;
  html(
    "#mode",
    code
      ? "房间 " + code
      : $("#mode").disabled
        ? cityFor(g).name + " · 单人"
        : cityFor(g).name + " · 换城/角色",
  );
  html("#friends", icon("friends") + (code ? "房间信息" : "好友联机"));
  const fresh = resetMap;
  if (fresh) {
    closePanels();
    sentReceipt = "";
    resetCards(g, p, code, initial?.seen);
  }
  eventBar(g, p, esc);
  updateMap(g, me, resetMap);
  resetMap = false;
  calendar(g, p);
  dayChange(g, p, fresh, arrivalDelay(), code, initial?.paper);
  showSky(fresh);
  controls(p, t);
  offer();
  const a = g.auctions[parcel(p.pos, p)];

  if (a?.phase === "bid" && a.members.includes(me) && a.offers[me] == null) {
    const key = g.round + "-" + p.pos + "-" + a.end;
    if (activeAuction !== key) {
      activeAuction = key;
      extra = 0;
      open("auction");
    } else if (popup === "auction") auctionPanel();
  } else if (popup === "auction") close();
  if (popup === "bank" && awaitingPurchase(p)) {
    close();
    lastVisit = "";
  }
  if (p.choice && popup !== "answer") open("answer");
  else if (!p.choice && popup === "answer") close();
  const beforeVisit = popup;
  visitPrompt();
  clock();
  dashboard(g, p, code, seats, fresh);
  syncPanels();
  feedback(g, p, fresh, arrivalDelay(), playerPoint, dropPoint, pickupTiming);
  if (grace && ["stock", "market", "bank"].includes(popup)) close();
  if (popup === "shop" && (p.visit !== "shop" || p.ready || grace || g.over))
    close();
  salePanel();
  opening(g, p);
  clock();
  if (g.sale) {
    close();
    receipt.close();
    return;
  }
  if (g.over && !["paper", "news"].includes(popup)) open("result");
  else if (
    beforeVisit === popup &&
    (popup === "shop" ||
      popup === "items" ||
      popup === "detail" ||
      popup === "market" ||
      popup === "stock" ||
      popup === "pick" ||
      popup === "tile" ||
      popup === "bank" ||
      popup === "news" ||
      popup === "portfolio")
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
  const owner = esc(g.players[s.owner]?.name ?? "系统");
  const submit = (label, v) => btn(label, "raisePublic:" + v, "", cash < v);
  const bid = !can
    ? "原业主仅旁观"
    : leading
      ? "你暂时领先，已预留 " + money(s.high)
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
  const payment =
    s.source === "vacant_land_auction"
      ? "市里拍卖空地，所有人都能出价。"
      : s.seized
        ? `市里已按估价的 ${s.pct}% 给 ${owner} 的银行账户转了 ${money(s.base)}。拍卖款归市里。`
        : `拍卖款全部存入业主 ${owner} 的银行账户。`;
  el.innerHTML = `<small>${cause(g, s)} · ${sources[s.source]}</small><h3>${t.name} · ${t.big ? (t.lv ? businessName(t) : "大型地皮") : levels[t.lv]} ${t.lv} 级</h3>
 <p>${payment}<br>估值 ${fmt(s.value)} · 起拍 ${fmt(s.base)}</p>
 <div class="high">${s.high ? esc(g.players[s.leader].name) + " 领先" : "还没人出价"}<strong>${money(s.high || s.base)}</strong></div>
 <p>${["等待叫价", "一次", "两次"][s.calls]} · <b data-time="${s.next}"></b> 后${s.calls === 2 ? "三次落槌" : "叫价"}<br>可用现金 ${fmt(cash)} · 最低报价 ${fmt(price)}</p>${bid}`;
  if ($("#publicPrice")) {
    $("#publicPrice").value = saved || "";
    if (typing) $("#publicPrice").focus();
  }
  clock();
}
let warnedRound = "";
function skipWait() {
  const end = Math.max(
    0,
    ...seats.map((s, i) => (!s.online && !g.players[i].ready ? s.skipAt : 0)),
  );
  return Math.max(0, Math.ceil((end - serverTime()) / 1000));
}
function clock() {
  if (!g) return;
  const skip = $('[data-cmd="skip"]');
  if (skip && g) {
    const wait = skipWait();
    skip.disabled = wait > 0;
    skip.textContent = wait ? "等重连 " + wait + " 秒" : "跳过离线玩家";
  }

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
    showcase ||
    (code && !ws) ||
    inMotion() ||
    player().rentDue ||
    player().visit ||
    Object.keys(g.auctions).length
  )
    return;
  if (!dlg.open && paperReady(g, player())) open("paper", null, "auto");
}, 250);
let automaticPaper = false;
function reading() {
  return dlg.open && ["news", "paper"].includes(popup);
}
function acknowledgePaper() {
  if (!reading() || !dlg.querySelector(".paper")) return;
  paperRead(g, player());
  autoSave();
  controls(player(), g.board[parcel(player().pos, player())]);
  foldPaper(!automaticPaper);
  rustle();
}
function close() {
  welcoming = false;
  popup = "";
  dlg.close();
}
function open(type, k, tab = "", restore = false) {
  const p = player();
  if (
    financePage(type) &&
    (p.visit || type === "stock") &&
    awaitingPurchase(p)
  ) {
    toast("请先购买或取消购地");
    return;
  }
  if (
    type === "auction" &&
    popup === p.visit &&
    (financePage(popup) || popup === "shop")
  ) {
    interrupted = { key: landingKey() + "/" + p.visit, sel };
  }
  if (!restore && financePage(type))
    beginFinance(type, tab, tab === "company" ? k : null);
  hidePeek();
  if (k != null) sel = k;
  if (popup !== type) {
    dlg.scrollTop = 0;
    release(dlg);
  }
  popup = type;
  if (type === "paper") automaticPaper = tab === "auto";
  refresh();
  if (!dlg.open) dlg.showModal();
  if (["news", "paper"].includes(type)) {
    protect(dlg);
  }
}
function panel(title, body, lock = false) {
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

  syncGuard(dlg);
  dlg.scrollTop = top;
}
function visitPrompt() {
  const p = player();
  if (
    (popup === "rent" && !p.rentDue) ||
    (popup === "navigate" && p.visit !== "navigate")
  )
    close();
  announce(g, p, esc, inMotion() || !!p.choice);
  confirmRead();
  if (inMotion() || p.choice) return;
  if (p.rentDue) {
    if (popup !== "rent") open("rent");
    return;
  }
  const key = landingKey() + "/" + p.visit;
  if (
    interrupted &&
    (key !== interrupted.key || p.ready || g.over || grace || g.sale)
  )
    interrupted = null;
  if (
    !p.visit ||
    p.officeDone ||
    p.visit === "insurance" ||
    p.ready ||
    g.over ||
    grace ||
    g.sale ||
    popup === "auction" ||
    awaitingPurchase(p)
  )
    return;
  if (interrupted) {
    const saved = interrupted;
    interrupted = null;
    lastVisit = key;
    open(p.visit, saved.sel, "", true);
    return;
  }
  if (mandatory(p, g) && popup !== "bank") {
    lastVisit = key;
    open("bank");
    return;
  }
  if (lastVisit === key) return;
  lastVisit = key;
  open(p.visit, 0);
}
function visitFooter(p, type) {
  if (p.visit !== type) return "";
  if (p.remaining)
    return btn(
      "办完出发 · 继续走 " + p.remaining + " 步",
      "resume:" + p.pos,
      "gold full",
    );
  return btn("返回棋盘", "close", "ok full");
}
function buildingPanel(p) {
  const t = g.board[parcel(p.pos, p)];
  if (!t || !upgradeOpen(g, p)) return close();
  const coupon = buildCost(p, t) < cost(t);
  panel(
    t.name + " · 想在这里建什么？",
    "<p>选择建筑后再确认付款。" +
      (coupon ? "原价 " + money(cost(t)) + "，可用建设券。" : "") +
      "</p>" +
      kindChoices(
        1,
        "建设 " + money(buildCost(p, t)) + (coupon ? " 起" : ""),
        (label, i) => btn(label, "build:" + i, "", p.cash < buildCost(p, t)),
        -1,
        t,
      ),
  );
}
function picker(current, inRoom) {
  const r = roles[current];
  const choices = roles
    .map((role, i) => {
      const taken = inRoom && seats.some((q, j) => j !== me && q.role === i);
      return `<button class="${i === current ? "picked" : ""}" data-cmd="role:${i}" style="--tone:${role.color}" aria-pressed="${i === current}" ${taken ? "disabled" : ""}>
    <canvas data-art="hero${i}"></canvas><b>${role.name}</b>${taken ? "<small>已选用</small>" : i === current ? icon("check") : ""}</button>`;
    })
    .join("");
  return `<div class="wardrobe">
    <div class="star" style="--tone:${r.color}">${bay()}<canvas data-art="actor${current}"></canvas>
    <div><b>${r.name}</b><small>${r.job}</small></div></div>
    <div class="roleGrid">${choices}</div>
   </div><p class="quote">「${r.line}」<small>${r.bio}</small></p>`;
}
let selectedTown = "bay";
dlg.addEventListener("change", (e) => {
  if (
    (e.target.name === "town" || e.target.id === "soloCount") &&
    popup === "characters"
  ) {
    chosenCount = +$("#soloCount").value;
    selectedTown = town();
    dlg.querySelector('[data-cmd="enterTown"]').textContent =
      selectedTown === soloMap
        ? chosenCount === soloCount
          ? "进入棋盘"
          : "按新人数重新开局"
        : "在新城市重新开局";
  }
});
function refresh() {
  if (popup === "saves" && !code) return showSaves();
  welcoming = false;
  let p = player(),
    off = p?.ready || g?.over || (code && grace);
  if (popup === "construct") buildingPanel(p);
  if (financePage(popup)) financePanel(g, p, off, panel);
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
  if (popup === "answer" && p.choice)
    panel(
      p.choice.id === "mirror" ? "镜面骰 · 选择一面" : "旧物交换 · 挑一件带走",
      pickOne(g, p, btn),
      true,
    );
  if (popup === "garage" && p.vehicle)
    panel(
      "我的座驾 · " + models[p.vehicle.id][p.vehicle.skin],
      garage(p.vehicle.id, btn, true),
    );
  if (popup === "motion")
    panel(
      "动态效果",
      preferences(!code && !ws && !g.over, diceGranted) +
        (!code && location.protocol !== "file:"
          ? btn("返回主菜单", "mainMenu", "full")
          : "") +
        (!code && !ws && diceGranted && !g.over
          ? btn("单人调试 · 领取第二批道具", "tryGear", "full gold")
          : ""),
    );
  if (popup === "shop" && p.visit === "shop") {
    const prev = $(".shelf")?.scrollTop || 0;
    panel(
      "道具商城",
      storefront(g, p, Math.max(0, p.cash - locked(g, p)), btn, sel) +
        visitFooter(p, "shop"),
    );
    $(".shelf").scrollTop = prev;
  }
  if (popup === "detail") panel(deck[sel].name, itemDetails(g, p, sel, btn));
  if (popup === "items") {
    const prev = $(".itemGrid")?.scrollTop || 0;
    panel(
      "我的道具" +
        (p.vehicle
          ? btn(
              models[p.vehicle.id][p.vehicle.skin] + " · 换外观",
              "garage",
              "changeRide",
              !!p.roll || !!p.stay,
            )
          : ""),
      inventory(g, p, btn, bagIndex, bagFilter),
    );
    $(".itemGrid").scrollTop = prev;
    readBag();
  }
  if (popup === "pick")
    panel(
      deck[sel].name,
      selectCard(g, p, sel, btn, site, p.cash - locked(g, p)),
    );
  for (const el of dlg.querySelectorAll("[data-ride]")) {
    el.getContext("2d").drawImage(
      driver(p.role, { id: el.dataset.ride, skin: +el.dataset.skin }, "right"),
      0,
      0,
    );
  }
  if (popup === "rent" && p.rentDue)
    panel(
      "是否使用免租券？",
      `<p>${g.board[parcel(p.pos, p)].name} · 房东 ${esc(g.players[g.board[parcel(p.pos, p)].owner].name)}<br>这块地收 ${money(p.rentDue.parts[0][1])}。房东在同一条街上的其他房产只收一半，共 ${money(p.rentDue.amount - p.rentDue.parts[0][1])}。</p><p>整街租金 ` +
        money(p.rentDue.amount) +
        " · 剩余 <b data-time='" +
        p.rentDue.end +
        "'></b></p><p>超时会保留免租券。有减租券就自动用，没有就付全额。</p>" +
        btn("使用免租券 · 实付 ¥ 0", "payRent:1", "gold full") +
        btn(
          p.cards[cards.half_rent]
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
    const t = g.board[parcel(p.pos, p)],
      build = payKind.build,
      amount = build ? cost(t) : salePrice(g, t),
      initial = build && payKind.kind != null,
      coupon = cards[build ? "building_coupon" : "buy_coupon"],
      hasCoupon = p.cards[coupon] > 0;
    if (build ? !upgradeOpen(g, p) : !purchaseOpen(g, p, serverTime()))
      return close();
    panel(
      t.name +
        (initial
          ? " · 建造" + businesses[payKind.kind][0]
          : build
            ? " · 升级"
            : " · 购地"),
      (build && amount !== baseCost(t)
        ? "<p>" +
          g.policy.label +
          " · 原价 " +
          money(baseCost(t)) +
          " → " +
          money(amount) +
          "</p>"
        : "") +
        (initial
          ? "<p>确认后就能开业。以后想换一种建筑，需要用改建卡。</p>"
          : "") +
        (hasCoupon
          ? "<p>" +
            (build
              ? `用建设券省 ${money(amount - discount(amount))}，付款后剩 ${money(p.cash - discount(amount))} 现金。`
              : `先付全款。按现在的价格买到可返 ${money(buyRebate(amount))}，竞价以成交价为准。没买到，钱和券都退回。`) +
            "</p>" +
            btn(
              build
                ? "建设券 · 支付 " + money(discount(amount))
                : "使用购地补贴券 · 先付 " + money(amount),
              "confirmPay:1",
              "gold full",
              p.cash < (build ? discount(amount) : amount),
            )
          : "") +
        btn(
          (hasCoupon
            ? build
              ? "不用券 · 支付 "
              : "不用券 · 先付 "
            : "确认建设 · 支付 ") + money(amount),
          "confirmPay:0",
          hasCoupon ? "full" : "gold full",
          p.cash < amount,
        ) +
        (initial ? btn("重新选择", "construct", "full") : "") +
        (hasCoupon
          ? `<details class="payHelp"><summary>${deck[coupon].name}怎么算？</summary>${deck[coupon].description}</details>`
          : ""),
    );
  }
  if (popup === "portfolio")
    panel(
      "资产明细",
      portfolio(g, g.players[sel]) +
        (sel === me ? btn("查看个人资金流水", "flow", "full") : ""),
    );
  if (popup === "paper")
    panel("海湾周报", newspaper(g, p) + continueHint, true);
  if (popup === "news")
    panel(
      g.paper ? "海湾周报 · 快讯" : "海湾快讯",
      newspaper(g, p, true) +
        archive(g, p, esc) +
        '<div class="feed">' +
        report(g, p, true) +
        "</div>" +
        continueHint,
      true,
    );
  if (popup === "help")
    panel(
      "玩法指南",
      btn("动态效果与调试", "motion", "full") +
        (!code && g.round === 1 && !p.roll
          ? btn("选择城市和角色", "mode", "full")
          : "") +
        `<h3>先走一圈</h3>
<p>所有人一起行动。一回合就是一天。选好方向，掷骰出发，办完事情点「结束回合」。单人局可以选择 0～7 位电脑对手，好友房可以设倒计时，超时系统会替你掷骰。</p>
<p>停在岔路口，下次出发前点箭头选路。途中经过岔路，系统随机选路。点击左上角资金看资产和投资，点击日期看城市动态，点击右侧奖杯看排行。再点一次或按 Esc 收起。按 F6 可依次聚焦这些入口。单指拖动棋盘，双指开合或用滚轮缩放。点「回位」或按空格键看自己。在「菜单 → 设置」里可调整界面大小。窄屏时在「菜单」里换城和选角色，紧凑和小号界面的「全图」在左下角的小地图里。点小地图或玩家头像也能定位。</p>
<p>${g.roadVersion === 2 ? "从月洞桥起点往右走 3 步到纸伞巷，往左走 3 步到木排巷。南边的乌篷渡免费，两个码头之间只走 1 步，正好停在码头就等下次再过河。" : g.mapId === "maple" ? "从灯市区出发，向上走 2 步就到纸伞巷的银行。向下沿鱼灯巡游路走 5 步，就能在米仓巷路口选择下一次往哪走。" : "想试试买道具？从起点选北岸环路，用遥控骰走 4 步。在银行办完事继续走，就能到道具商城。想试试投资？选北湾近道走 5 步，路上经过工厂交易所，最后停在命运格。"}</p>
<h3>路过和停下，有什么区别？</h3>
<p>银行在${g.board
          .filter((t) => t.office === "bank")
          .map((t) => t.name)
          .join(
            "和",
          )}。路过银行、证券交易所或工厂交易所时，你会停下来办事，办完再走剩下的步数。存取成功就会离开。想贷款要正好停在银行，先办贷款再存取。中立银行免费存取，有欠款要先补。私人银行存取另付 2.5%，可以跳过。每人只能借一笔，每 7 天利息 2%，可以提前还清。</p>
<p>道具商城要停下才能逛，每次有 3～5 件商品，只收现金。地上的道具和礼包也要停下才能捡。停在${g.board.find((t) => t.office === "insurance").name}的海湾保险，先买地或交租，再自动掷骰投保，每点保 ${rules.insuranceDays} 天，花 ${rules.insuranceDays * rules.premium} 元现金。赔款存入银行。</p>
<p>道具可以连续用，每天只能移动一次。转向卡让你原地掉头，捞捞网挂到捡中为止。走完后，有些移动道具可以先选好，下次掷骰时自动用，也可以提前取消。移动道具和车辆加成只能选一种。</p>
<p>住院、被拘留或住酒店时，还能收租、买卖股票和使用不影响移动的道具。墙上的电视会直播其他玩家在棋盘上的行动。点一下放大，再点画面缩小。想自己看别处，点「查看地图」。</p>
<h3>买地和收租</h3>
<p>先决定买不买地，才能手动结束回合。普通地先取消，结束回合前还可以点右下角的购买按钮。遇到银行等同格业务，取消后就去办事，这次不能回头买地。</p>
<p>点购买先扣底价。${joinSeconds} 秒内有人抢同一块地，就有 ${bidSeconds} 秒各自秘密报价。没买到的人全额退款。即使已点结束回合，也要留意竞价提示。</p>
<p>产权定下来才开始收租。你停在别人的住宅地上，脚下这块付全租，同一条街上同一位房东的其他住宅各付半租。你付现金，房东收进银行。</p>
<p>普通住宅地没盖房也收租。大型用地临街占两格，买地时不用选建筑，等下次停在任一格才能开业。开业前不收费，开业后想换生意要用改建卡。两种地产都能升到 5 级。停在自己的地上，先办业务再升级。新开的店下次停留才提供服务。自家酒店免房费，不掷住宿骰。美食城每级有六道菜，用餐骰掷出几点就上第几道菜。</p>
<p>鼠标移到房产或设施上看简要信息，点击看详情。点击左下角「小地图」可切换地图显示方式，按住 Tab 暂看租金，点排行里的金额查资产。</p>
<h3>公开拍卖</h3>
<p>拍卖开始前有 5 秒准备时间。每次加价至少 100 元，有人出价就重新叫价。连喊三次没人加价，最高价成交。</p>
<p>闲置空地人人能拍，地款交市里。强制拍卖时原业主不能出价，卖房的钱全归原业主。市里征收房产时，先按估价的 90%～110%补偿原业主，拍卖款归市里。</p>
<h3>投资和周报</h3>
<p>投资用存款，每份占 5%。工厂买入免手续费，卖出收 ${factorySellRate / 100}%。路过工厂交易所最多交易 ${factoryLimit(true)} 份，停下最多 ${factoryLimit(false)} 份，所有工厂的买入和卖出加在一起算。每 7 天重估一次，按分红当天开始时持有的份数分钱。工厂连续亏损也可能倒闭。</p>
<p>当天行动结束前，随时可以买卖股票，买卖都收手续费，${stockFeeText}。股票和工厂份额确认后立即成交，不能撤单。每天结束时更新股价。</p>
<p>每周按日均存款发利息，周利率 ${tuning.bankRate * 100}%。前 12 周每人每周另领 1,000 元现金。从第 13 周起，现金靠后的玩家有机会领现金，净资产靠后的玩家有机会领减租券。</p>
<p>培训机构能加快学习进度，升学要去夜校免费考试。每升一级，每周多领 100 元，最高博士。</p>
<p>开局每人有 15,000 元现金和 12,000 元存款，另有 36,000 元现金和 36,000 元存款由所有人平分。最后按净资产排名，未还贷款要扣掉。</p>
<p>周末结算后，现金加存款仍为负数，市里会随机收购一处符合条件的地产，按估价的 90%～110% 付钱，再公开拍卖。新一周第一天收到周报，点底栏「周报」可以重看。</p>` +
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
      "<p>新局首次操作后，上一份自动存档会移到「上次切换前」。手动存档不受影响。</p>" +
        mapPicker(soloMap) +
        seatPicker() +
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
      '<div class="results"><div>' +
        panorama("podium") +
        '<div class="champion">' +
        icon("crown") +
        '<canvas data-art="actor' +
        winner.role +
        '"></canvas><b>' +
        esc(winner.name) +
        " · 净资产第一</b></div>" +
        '</div><div class="podiumRanks">' +
        $("#ranks .list").innerHTML +
        "</div></div>" +
        '<div class="detail"><b>我的资产</b><br>' +
        Object.entries(balances(g, p))
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => k + " " + money(v))
          .join("　") +
        "</div>" +
        '<div class="resultChoices">' +
        btn("海湾周报与故事回顾", "news", "full") +
        (!code ? btn("单人存档", "saves", "full") : "") +
        actions +
        (code ? btn("退出房间", "leave", "full") : "") +
        "</div>",
      true,
    );
  }
  if (popup === "offline")
    panel(
      "单人离线版",
      "<p>好友联机需要运行 Node.js 房间服务。当前离线文件可以选择最多七位电脑对手完成一局。</p>",
    );
  if (popup === "characters")
    panel(
      "城市与角色",
      mapPicker(selectedTown) +
        seatPicker(false, chosenCount) +
        picker(soloRole, false) +
        btn(
          selectedTown === soloMap
            ? chosenCount === soloCount
              ? "进入棋盘"
              : "按新人数重新开局"
            : "在新城市重新开局",
          "enterTown",
          "gold full",
        ),
    );
  if (popup === "friends") {
    const last = recentRoom(),
      saved = last && seat(last);
    panel(
      "好友联机",
      (saved
        ? btn(
            "回到房间 " +
              last +
              " · " +
              esc(saved.name) +
              " · 第 " +
              saved.day +
              " 天",
            "returnRoom:" + last,
            "gold full",
          )
        : "") +
        '<p>2–8 人 · 开局后服务器自动保存。下次请用同一浏览器和网址回房。</p><label>昵称<input id="nick" maxlength="8" placeholder="取个名字"></label><label>加入房间<input id="room" inputmode="numeric" maxlength="6" placeholder="输入六位房间号" value="' +
        esc(new URLSearchParams(location.search).get("room") || "") +
        '"></label>' +
        btn("加入房间", "join", "ok full") +
        mapPicker(soloMap) +
        seatPicker(true, maxPlayers) +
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
  }
  if (popup === "lobby" || popup === "info")
    panel(
      "房间 " + code,
      "<p>" +
        cityFor({ mapId: roomMap }).name +
        "市　" +
        (roomLimit ? roomLimit + " 天 · 可续战" : "无限回合") +
        "　每轮 " +
        (seconds ? seconds + " 秒" : "不限时") +
        "　" +
        seats.length +
        " / " +
        roomCapacity +
        " 人</p>" +
        (pausedDay
          ? `<div class="saveHeading"><strong>第 ${pausedDay} 天 · 游戏已暂停</strong><small>${roomError ? "保存失败，请先不要退出。" : "计时已冻结。请通知朋友用原浏览器返回本房间，等人到齐后再继续。"}</small></div>`
          : popup === "lobby"
            ? picker(seats[me].role, true)
            : `<p>${roomError ? "服务器保存失败，请先不要退出。" : "服务器自动保存。所有人离线后暂停，回来时用原浏览器恢复座位。"}</p>`) +
        '<div class="crew">' +
        seats
          .map(
            (s, i) =>
              `<div title="${roles[s.role].name}"><canvas data-art="hero${s.role}"></canvas><b>${esc(s.name)}</b><small>${!s.online ? "离线" : i === host ? "房主" : s.ready ? "已准备" : "在线"}</small></div>`,
          )
          .join("") +
        "</div>" +
        btn("复制邀请链接", "copy", "full") +
        (navigator.share && invitation()
          ? btn("分享邀请", "inviteShare", "full")
          : "") +
        '<div id="inviteManual"></div>' +
        (popup === "info" && host === me && !g.limit
          ? btn("本轮结束后结算", "finish", "full", g.endRequested)
          : "") +
        (pausedDay
          ? host === me
            ? btn("继续游戏", "continueRoom", "gold full")
            : "<p>等待房主继续游戏</p>"
          : popup === "lobby"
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
        (popup === "info" && me === host && !g.over
          ? btn("保存并暂停全房", "pauseRoom", "gold full")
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
  post(g, player(), 90000, 0, "单人调试奖励");
  close();
  render();
  toast("已领取 99 枚遥控骰 · 现金 +90,000");
});
bindFinance(dlg, refresh);
function leaveOffice() {
  const p = player();
  const visiting = p.visit === popup;
  close();
  if (visiting && p.remaining) action("resume", p.pos);
  else if (visiting && p.visit === "bank") action("leaveBank", p.bankSerial);
  else if (
    visiting &&
    officePending(p) &&
    ["market", "stock"].includes(p.visit)
  )
    action("leaveExchange", p.pos, p.visit);
}
dlg.addEventListener("input", ({ target }) => {
  if (
    popup !== "pick" ||
    deck[sel]?.id !== "mail" ||
    !["sendCash", "withdraw"].includes(target.id)
  )
    return;
  const n = Number(target.value),
    p = player();
  $(target.id === "sendCash" ? "#withdraw" : "#sendCash").value = n;
  $("#afterCash").textContent =
    "存后现金 " + (p.cash - n) + " · 存款 " + (p.bank + n);
});
function click(e) {
  if (e.target.closest("#debugDice,.peekKind,[data-panel]")) return;
  const el = e.target.closest("button");
  if (!el) {
    const r = e.target.closest("[data-focus]");
    if (r) camera("focus", +r.dataset.focus);
    return;
  }
  const [cmd, arg] = (el.dataset.cmd || el.id).split(":"),
    n = Number(arg);
  hidePeek();
  if (cmd === "singleGame") {
    solo();
    if (slots.some((id) => slot(id))) {
      welcoming = true;
      open("saves");
    } else {
      selectedTown = soloMap;
      chosenCount = soloCount;
      open("characters");
    }
    return;
  }
  if (cmd === "mainMenu") {
    autoSave();
    location.replace(location.pathname);
    return;
  }
  if (cmd === "onlineGame") {
    open("friends");
    return;
  }
  if (cmd === "inviteShare") {
    navigator.share({ title: "海湾大亨", url: invitation() }).catch(() => {});
    return;
  }
  if (cmd === "busy" || el.disabled) return;
  if (
    [
      "saves",
      "confirmSave",
      "backBoard",
      "loadSlot",
      "writeSlot",
      "eraseSlot",
      "importSave",
      "exportSave",
    ].includes(cmd)
  )
    return saveClick(cmd, arg);
  if (cmd === "returnRoom") {
    const saved = seat(arg);
    if (saved) {
      name = saved.name;
      join(arg, saved.key);
    }
    return;
  }
  if (cmd === "pauseRoom" || cmd === "continueRoom") return action(cmd);
  if (
    cmd === "tryGear" &&
    !code &&
    !ws &&
    diceGranted &&
    !g.over &&
    popup === "motion"
  ) {
    for (const c of deck) if (c.no >= 36) give(player(), c.index, 2);
    autoSave(true);
    close();
    open("items");
    return;
  }
  if (cmd === "drive" || cmd === "unnet" || cmd === "skin") {
    if (cmd === "skin") close();
    return action(cmd, n);
  }
  if (cmd === "takeOption" && player().choice)
    return action("choose", n, player().choice.end);
  if (cmd === "reserve" || cmd === "cancelPlan") {
    close();
    return cmd === "reserve"
      ? action("reserve", 0, deck[n].id)
      : action(cmd, n);
  }
  if (cmd === "odd") {
    close();
    return action(player().roll ? "reserve" : "roll", n, "parity_dice");
  }
  if (cmd === "filter") {
    bagFilter = arg;
    bagIndex = -1;
    refresh();
    $(".itemGrid").scrollTop = 0;
    return;
  }
  if (cmd === "detail" && popup === "items") {
    bagIndex = n;
    refresh();
    return;
  }
  if (cmd === "items" && popup !== "pick") bagFilter = "全部";
  if (cmd === "shelf") {
    sel = n;
    refresh();
    return;
  }
  if (cmd === "restock") {
    sel = 0;
    return action("card", cards.bell);
  }
  if (cmd === "swap") return action("swap", n, Number(el.dataset.offer));
  if (
    financePage(popup) &&
    financeClick(g, player(), cmd, arg, action, refresh, leaveOffice)
  )
    return;
  if (cmd === "purchase" && popup === "shop") {
    action("buyItem", n, player().shopSerial);
    return;
  }
  if (cmd === "close" && popup === "shop") return leaveOffice();
  if (cmd === "paper" && (!g.paper || (duePaper() && !paperReady(g, player()))))
    return;
  if (cmd === "close" || cmd === "firm") acknowledgePaper();
  if (cmd === "warp") {
    if (!canWarp()) return toast("请在单人调试中完成当前操作后传送");
    close();
    camera("warp");
    toast("点击编号传送，随后点箭头选方向 · Esc 取消");
    return;
  }
  if (cmd === "firm") {
    open("market", n, "company");
    return;
  }
  if (cmd === "flow") {
    open("bank", null, "history");
    return;
  }
  if (cmd === "browse" && popup === "tile") {
    sel = n;
    tilePanel();
    dlg.scrollTop = 0;
    return;
  }
  if (cmd === "mode") {
    selectedTown = soloMap;
    chosenCount = soloCount;
    open("characters");
    return;
  }
  if (cmd === "enterTown") {
    if (selectedTown !== soloMap || chosenCount !== soloCount) {
      soloCount = chosenCount;
      solo(g.limit, selectedTown);
      autoSave(true);
    } else close();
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
  if (cmd === "raisePublic" || cmd === "drop") {
    const value = arg === "custom" ? Number($("#publicPrice").value) : n;
    return action(cmd, value, g.sale?.id);
  }
  if (el.closest(".primary")) {
    const now = performance.now();
    if (now - lastTurn < 360 && lastTurn) return;
    lastTurn = now;
  }
  if (cmd === "labels") {
    camera(cmd);
    return;
  }
  if (cmd === "locate") {
    close();
    camera("focus", n);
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
      player().cards[cards[cmd === "build" ? "building_coupon" : "buy_coupon"]])
  ) {
    payKind = { build: cmd === "build", kind: arg == null ? null : n };
    open("pay");
    return;
  }
  if (["extend", "finish", "resume", "loan"].includes(cmd)) {
    if (cmd !== "loan") close();
    action(cmd, Number.isFinite(n) ? n : undefined);
    return;
  }
  if (["roll", "ready", "start", "prepare", "again", "skip"].includes(cmd)) {
    action(cmd);
    return;
  }
  if (cmd === "pass") {
    dismissOffer();
    return;
  }

  if (cmd === "buy" || cmd === "build") $("#offer").hidden = true;
  if (["zoom", "focus", "overview"].includes(cmd))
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
  } else if (cmd === "stock" || cmd === "market") open(cmd, n || 0);
  else if (cmd === "close") {
    if (financePage(popup) && dismissDetails()) {
      refresh();
      return;
    }
    if (financePage(popup))
      return mandatory(player(), g) ? undefined : leaveOffice();
    if (g?.over && ["paper", "news", "saves"].includes(popup)) open("result");
    else close();
  } else if (cmd === "friends")
    open(location.protocol === "file:" ? "offline" : code ? "info" : "friends");
  else if (cmd === "create" || cmd === "join") {
    name = $("#nick").value.trim();
    roomCapacity = +$("#roomCapacity").value;
    seconds = +$("#seconds").value;
    roomLimit = +$("#limit").value;
    roomMap = town();
    const id = cmd === "join" ? $("#room").value.trim() : "";
    if (!name || (cmd === "join" && !/^\d{6}$/.test(id)))
      return toast("请填写昵称和正确的房间号");
    const prior = id && seat(id);
    join(id, prior && prior.name === name ? prior.key : undefined);
  } else if (cmd === "leave") leave();
  else if (cmd === "copy") copyInvitation();
  else if (cmd === "endless" || cmd === "solo") {
    soloCount = +$("#soloCount")?.value || soloCount;
    solo(cmd === "solo" ? defaultDays : 0, town());
    autoSave(true);
  } else open(cmd, arg == null ? null : n);
}
// Long pressing inspects the same control without toggling it on release.
let drivePress, driveHold;
document.addEventListener("pointerdown", (e) => {
  clearTimeout(drivePress);
  driveHold?.classList.remove("peek");
  driveHold = null;
  const slot = e.target.closest(".driveSlot");
  if (slot && e.pointerType === "touch")
    drivePress = setTimeout(() => {
      driveHold = slot;
      slot.classList.add("peek");
    }, 430);
});
for (const event of ["pointerup", "pointercancel"])
  document.addEventListener(event, () => clearTimeout(drivePress));
document.addEventListener(
  "click",
  (e) => {
    if (driveHold && e.target.closest(".driveSlot") === driveHold && e.detail) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },
  true,
);

function previewKind(e) {
  const tile = e.target.closest(".kindTile");
  if (!tile) return;
  const grid = tile.parentElement;
  for (const el of grid.children) el.classList.toggle("preview", el === tile);
  grid.nextElementSibling.innerHTML = tile.querySelector("template").innerHTML;
}
for (const event of ["pointerover", "focusin", "click"])
  dlg.addEventListener(event, previewKind);
initPanels(refreshMap);
document.addEventListener("click", click);
dlg.addEventListener("click", (e) => {
  if (reading()) {
    if (e.target.closest("button, a, summary")) return;
    e.stopPropagation();
    acknowledgePaper();
    if (g.over) open("result");
    else close();
    return;
  }
  if (!["tile", "detail", "items", "pick"].includes(popup) || e.target !== dlg)
    return;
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
  if (popup === "shop") {
    e.preventDefault();
    leaveOffice();
    return;
  }
  if (financePage(popup) && dismissDetails()) {
    e.preventDefault();
    refresh();
    return;
  }
  if (popup === "bank" && mandatory(player(), g)) {
    e.preventDefault();
    return;
  }
  if (financePage(popup)) {
    e.preventDefault();
    return leaveOffice();
  }
  acknowledgePaper();
  if (g?.over && ["paper", "news", "saves"].includes(popup)) {
    e.preventDefault();
    open("result");
    return;
  }
  if (["answer", "lobby", "result", "navigate", "rent"].includes(popup))
    e.preventDefault();
  else popup = "";
});
html("#labels", icon("layers") + "<b>精简地图</b>");
html("#radar", icon("map") + "小地图" + icon("down"));
html("#feedKey", icon("news") + "<span>快讯</span><b hidden></b>");
html("#help", icon("help") + "玩法");
function canWarp() {
  const p = player();
  return (
    !code &&
    !ws &&
    diceGranted &&
    !p.stay &&
    !g.over &&
    !g.sale &&
    !inMotion() &&
    !p.ready &&
    !p.remaining &&
    !p.visit &&
    !p.rentDue &&
    !Object.values(g.auctions).some((a) => a.members.includes(me)) &&
    !awaitingPurchase(p) &&
    !duePaper()
  );
}
$("#city").addEventListener("warpTo", (e) => {
  if (!canWarp() || !tiles[e.detail]) return;
  const p = player();
  Object.assign(p, {
    pos: e.detail,
    from: null,
    direction: null,
    forcedTurn: null,
    route: [],
    managed: !!p.roll,
    teleported: !!p.roll,
  });
  render();
  camera("focus");
  toast(
    "已传送至 " + g.board[parcel(p.pos, p)].name + " · 点箭头选择下一步方向",
  );
});
$("#city").addEventListener("chooseExit", (e) => action("direction", e.detail));
$("#city").addEventListener("inspect", (e) => {
  open("tile", e.detail);
});
document.addEventListener("keydown", (e) => {
  if (
    !dlg.open &&
    !$("#intro").open &&
    !receipt.open &&
    !$("#bulletin").open &&
    e.code === "Space" &&
    !e.target.closest("button,input,select")
  ) {
    e.preventDefault();
    camera("focus");
  }
});
const offlineEdition = location.protocol === "file:" || !!window.bayAudio;
const room = new URLSearchParams(location.search).get("room");
if (offlineEdition) solo();
else {
  const start = document.createElement("section");
  start.id = "startBay";
  start.innerHTML = `<div class="bayTitle"><div class="bayPan">${bay()}<h2>海湾大亨</h2><div>${[2, 1, 0, 3, 4].map((i) => '<canvas data-art="actor' + i + '"></canvas>').join("")}</div></div><nav><button class="gold" data-cmd="singleGame">${icon("compass")}单人游戏</button><button class="ok" data-cmd="onlineGame">${icon("friends")}联机游戏</button></nav></div>`;
  document.body.append(start);
}
paint();
if (!offlineEdition && /^\d{6}$/.test(room)) {
  let saved = seat(room);
  if (saved) {
    name = saved.name;
    join(room, saved.key);
  } else open("friends");
} else if (offlineEdition) {
  try {
    if (
      slots.some((id) => slot(id)) ||
      (recentRoom() && location.protocol !== "file:")
    ) {
      welcoming = true;
      open("saves");
    }
  } catch {}
}
