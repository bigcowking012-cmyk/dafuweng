import { panorama } from "./event-art.js";
import { landmarkId } from "./landmarks.js";
import { turnSound } from "./sound.js";
import { $, html, esc, money, btn, icon } from "./hud.js";
import { eligible, sources } from "./auction.js";
import { districts, levels, businesses, parcel } from "./city.js";
import { aid, bidSeconds } from "./game.js";
import { tuning } from "./industry.js";

const intro = $("#intro"),
  banner = $("#noticeDay");
let lastIntro = "",
  lastDay,
  hotel,
  pendingPaper = 0,
  lastPaper = 0,
  timers = [];
const reasons = {
  vacant_land_auction: "市政挂牌一块空地，成交仅取得地皮",
  debt_purchase: "本周结算后流动资金不足，系统按估值的 75% 收购地产",
  auction_card: "拍卖卡选中其他玩家的一栋建筑",
  city_expropriation: "市政征收随机选中的一栋建筑",
  citywide_expropriation: "市政征收每位有合适建筑的玩家各一栋，逐栋拍卖",
  forced_auction: "命运事件随机选中一栋建筑强制出售",
};
// Guard user dismissals only. Timed phase changes always remain authoritative.

export function protect(el) {
  el.dataset.guarded = String(performance.now() + 1500);
  const key = el.dataset.guarded;
  setTimeout(() => {
    if (el.dataset.guarded === key) delete el.dataset.guarded;
  }, 1500);
}
// Count actual foreground reading time. Holding a key or mouse down cannot dismiss on release.
let held = null;
document.addEventListener(
  "pointerdown",
  (e) => {
    const d = e.target.closest?.("dialog[data-guarded]");
    held = d && performance.now() < Number(d.dataset.guarded) ? d : null;
  },
  true,
);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden)
    for (const d of document.querySelectorAll(
      "#dialog[open][data-page=paper],#dialog[open][data-page=news],#receipt[open],#intro[open]",
    ))
      protect(d);
});
function ignoreEarly(e) {
  const dialog = e.target.closest?.("dialog[data-guarded]");
  const pressed =
    e.type === "click" &&
    held &&
    held === e.target.closest?.("dialog") &&
    e.detail > 0;
  if (e.type === "click") held = null;
  if (
    !pressed &&
    (!dialog || performance.now() >= Number(dialog.dataset.guarded))
  )
    return;
  if (e.type === "keydown" && !["Escape", "Enter", " "].includes(e.key)) return;
  e.preventDefault();
  e.stopImmediatePropagation();
}
for (const type of ["click", "cancel", "keydown"])
  document.addEventListener(type, ignoreEarly, true);
export function opening(g, p) {
  const s = g.sale,
    a = g.auctions[parcel(p.pos)];
  const pub = s?.preparing,
    sealed = a?.phase === "prepare" && a.members.includes(p.id);
  if (!pub && !sealed) {
    intro.close();
    return;
  }
  const key = pub ? "sale" + s.id : [g.round, p.pos, a.end].join("-");
  if (key === lastIntro) return;
  lastIntro = key;
  const t = g.board[pub ? s.site : parcel(p.pos)],
    title = pub ? sources[s.source] : "地产竞争购买";
  const label = pub
    ? eligible(s, p.id)
      ? "你可以参与竞拍"
      : "你是原业主 · 本场旁观"
    : "只有参与购买的玩家可以出价";
  const art = t.lv
    ? t.big
      ? landmarkId(t.kind, t.lv)
      : "villa" + t.d + t.lv
    : "lot";
  const summary = pub
    ? (s.ordinal === 1 ? reasons[s.source] + "。" : "") +
      (s.total > 1 ? " 第 " + s.ordinal + " / " + s.total + " 栋" : "")
    : a.members.length +
      " 人同时购买 · " +
      a.members.map((i) => esc(g.players[i].name)).join("、");
  const text = pub
    ? s.source === "vacant_land_auction"
      ? "全员可拍 · 成交款归系统，流拍仍无主。"
      : `原业主 ${esc(g.players[s.owner].name)}　估值 ${money(s.value)}<br>${s.source === "debt_purchase" ? "收购补偿已存入银行 ·  75% · " + money(s.base) + "。原业主不能竞拍，成交款归系统。" : s.seized ? "已征收，补偿入存款 " + money(s.base) + "，成交款归系统。原业主可参与。" : "未征收，原业主不可出价，成交款全额存入原业主银行账户。"}`
    : `暗标限时 ${bidSeconds} 秒，每人秘密报价一次。高价成交，同价抽签。超时按底价，未中标全额退回预付底价。`;
  html(
    "#intro",
    `${panorama(pub ? "auction" : "sealed")}<div class="paperKicker">${pub ? "公开拍卖" : "秘密报价"}　·　开场公告<span class="auctionClock">开拍倒计时 <b data-time="${pub ? s.next : a.end}"></b></span></div><h2>${title}</h2>${summary ? "<p>" + summary + "</p>" : ""}
 <div class="deed"><div class="lotPicture"><canvas data-art="${art}"></canvas></div><div><small>${districts[t.d]} · ${t.lv ? (t.big ? businesses[t.kind][0] : levels[t.lv]) + " Lv." + t.lv : "地皮"}</small><h3>${t.name}</h3>底价 <b>${money(pub ? s.base : a.price)}</b></div></div>
 <p>${text}</p><strong>${label}</strong>${btn("知道了", "introAck", "ok full")}`,
  );
  if (!intro.open) intro.showModal();
  protect(intro);
}
export function newspaper(g, p, full) {
  const w = g.paper,
    r = p.weeklyIncome;
  if (!w || w.day !== r?.day) return "";
  return `<div class="paper">${panorama("weekly")}<div class="paperKicker">晴港市　/　第 ${w.week} 周　·　第 ${w.day - tuning.week + 1}～${w.day} 天</div>
 ${r.subsidy ? `<div class="aid"><b>城市扶持补贴　+${money(r.subsidy)}</b><span>现金已到账 · 第 ${w.week}/${aid.weeks} 周${w.week === aid.weeks ? " · 扶持期结束" : ""}</span></div>` : ""}
 ${w.policy ? `<div class="aid">新周政策 · ${esc(w.policy)}</div>` : ""}<h3>本周关注</h3>${w.stories.map((s) => "<p>" + esc(s) + "</p>").join("")}
 <div class="figures"><div>工厂分红 · 存款<strong>+${money(r.dividend)}</strong></div><div>银行利息 · 存款<strong>+${money(r.interest)}</strong></div></div>
 ${full && w.featured != null && !g.over ? btn("查看周报企业", "firm:" + w.featured, "full") : ""}${full ? r.detail.map((s) => "<p>" + esc(s) + "</p>").join("") : '<div class="paperActions">' + btn("查看周报与快讯", "news", "full") + btn("知道了", "close", "ok full") + "</div>"}</div>`;
}
function schedule(fn, delay) {
  timers.push(setTimeout(fn, delay));
}
function clearDay() {
  timers.forEach(clearTimeout);
  timers = [];
  banner.hidden = true;
  $("#bar").classList.remove("newDay");
}
function flash(title, sub, duration, delay = 0) {
  schedule(() => {
    if (intro.open || document.body.classList.contains("selling")) return;
    banner.innerHTML = `<small>${sub}</small><strong>${title}</strong>`;
    banner.hidden = false;
    schedule(() => (banner.hidden = true), duration);
  }, delay);
}
let paperKey = "";
export function dayChange(g, p, reset, delay, room) {
  const day = g.round;
  if (reset) {
    clearDay();
    intro.close();
    lastIntro = "";
    pendingPaper = 0;
    paperKey = room ? "report/" + room + "/" + p.id : "";
    lastPaper = paperKey ? Number(sessionStorage.getItem(paperKey)) : 0;
    if (day === 1 && paperKey) {
      lastPaper = 0;
      sessionStorage.removeItem(paperKey);
    }
  } else {
    if (day > lastDay) {
      clearDay();
      turnSound("day");
      $("#bar").classList.add("newDay");
      schedule(() => $("#bar").classList.remove("newDay"), 1400);
      flash("第 " + day + " 天 · 新的一天", "第 " + lastDay + " 天结束", 1350);
      if (p.hotelDay === day)
        flash(
          "今日住宿休息 · 跳过移动",
          "明天恢复行动 · 可使用非移动道具",
          2300,
          1410,
        );
      else if (p.hotelDay === day - 1)
        flash("住宿结束 · 恢复行动", "可以正常掷骰了", 1600, 1410);
    }
    if (p.hotelDay !== hotel && p.hotelDay === day + 1) {
      flash(
        "入住大酒店 · 明天无法移动",
        (g.board[p.hotelSite]?.name ?? "大酒店") +
          " · 第 " +
          p.hotelDay +
          " 天住宿一天，无法掷骰",
        2600,
        delay,
      );
    }
  }
  pendingPaper =
    g.paper?.day > lastPaper && day === g.paper.day + 1 && !g.over
      ? g.paper.day
      : 0;
  lastDay = day;
  hotel = p.hotelDay;
}
export const duePaper = () => !!pendingPaper;
export function paperReady(g, p) {
  if (
    document.hidden ||
    p.weeklyIncome?.day !== pendingPaper ||
    !pendingPaper ||
    pendingPaper !== g.paper?.day ||
    intro.open ||
    g.sale ||
    banner.hidden === false ||
    !$("#offer").hidden ||
    $("#receipt").open ||
    $("#bar").classList.contains("newDay")
  )
    return false;
  return true;
}
export function paperRead(g, p) {
  if (
    pendingPaper &&
    pendingPaper === g.paper?.day &&
    pendingPaper === p.weeklyIncome?.day
  ) {
    lastPaper = pendingPaper;
    if (paperKey) sessionStorage.setItem(paperKey, String(lastPaper));
    pendingPaper = 0;
  }
}
