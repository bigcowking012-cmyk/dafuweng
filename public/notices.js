import { businessName } from "./city.js";
import { panorama } from "./event-art.js";
import { landmarkId } from "./landmarks.js";
import { turnSound } from "./sound.js";
import { $, html, esc, money, btn, icon } from "./hud.js";
import { eligible, sources } from "./auction.js";
import { cityFor, districts, levels, businesses, parcel } from "./city.js";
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
  vacant_land_auction: "市里拿出一块空地拍卖，谁出的价最高，这块地就归谁",
  debt_purchase: "原业主这周结账后现金和存款加起来仍有欠款，市里买下了这块地",
  auction_card: "拍卖卡选中其他玩家的一栋建筑",
  city_expropriation: "市里随机征收了一栋建筑，现在公开拍卖",
  citywide_expropriation:
    "市里从每位符合条件的业主手里各征收了一栋建筑，现在逐栋拍卖",
  forced_auction: "命运事件随机选中一栋建筑强制出售",
};
// Guard user dismissals only. Timed phase changes always remain authoritative.

const locks = new WeakMap();
export const continueHint =
  '<div class="continueHint" aria-live="polite">请稍候</div>';
export function syncGuard(el) {
  const locked = locks.has(el);
  for (const b of el.querySelectorAll(
    'button:is([data-cmd="close"],[data-cmd="introAck"],[data-cmd="ack"],[aria-label="关闭事件"])',
  ))
    b.disabled = locked;
  const proceed = el.querySelector(".receiptContinue");
  if (proceed) {
    proceed.disabled = locked;
    proceed.textContent = locked ? "请稍候" : "继续";
  }
  const hint = el.querySelector(".continueHint");
  if (hint) hint.textContent = locked ? "请稍候" : "点击任意位置继续";
}
export function release(el) {
  clearTimeout(locks.get(el)?.timer);
  locks.delete(el);
  delete el.dataset.guarded;
  syncGuard(el);
}
function resume(el, state) {
  if (document.hidden) return;
  state.start = performance.now();
  state.timer = setTimeout(() => release(el), state.left);
}
export function protect(el) {
  clearTimeout(locks.get(el)?.timer);
  const state = { left: 1000 };
  locks.set(el, state);
  el.dataset.guarded = "";
  syncGuard(el);
  resume(el, state);
}
document.addEventListener("visibilitychange", () => {
  for (const el of document.querySelectorAll("[data-guarded]")) {
    const state = locks.get(el);
    if (!state) continue;
    if (document.hidden) {
      clearTimeout(state.timer);
      state.left = Math.max(0, state.left - (performance.now() - state.start));
    } else resume(el, state);
  }
});
// A press started under a guard must not close a card on a late release.
let held = false;
document.addEventListener(
  "pointerdown",
  (e) => {
    held = !!e.target.closest?.("dialog[data-guarded]");
  },
  true,
);
for (const type of ["click", "cancel", "keydown"])
  document.addEventListener(
    type,
    (e) => {
      const dialog = e.target.closest?.("dialog");
      if (!dialog) return;
      if (type === "keydown" && !["Escape", "Enter", " "].includes(e.key))
        return;
      if (
        locks.has(dialog) ||
        (type === "click" && held && e.detail) ||
        (type === "keydown" &&
          e.repeat &&
          dialog.matches(
            "#intro,#receipt,#bulletin,[data-page=news],[data-page=paper]",
          ))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
export function cause(g, s) {
  const name = g.players[s.trigger]?.name;
  return name
    ? esc(name) + (s.source === "auction_card" ? " 使用拍卖卡" : " 抽中命运")
    : "周结算 · 市政收购";
}
export function opening(g, p) {
  const s = g.sale,
    a = g.auctions[parcel(p.pos, p)];
  const pub = s?.preparing,
    sealed = a?.phase === "prepare" && a.members.includes(p.id);
  if (!pub && !sealed) {
    intro.close();
    return;
  }
  const key = pub ? "sale" + s.id : [g.round, p.pos, a.end].join("-");
  if (key === lastIntro) return;
  lastIntro = key;
  const t = g.board[pub ? s.site : parcel(p.pos, p)],
    title = pub ? sources[s.source] : "有人和你看中了同一块地";
  const label = pub
    ? eligible(s, p.id)
      ? "你可以参与竞拍"
      : "你是原业主，这次不能出价。"
    : "只有参与购买的玩家可以出价";
  const art = t.lv
    ? t.big
      ? landmarkId(t.kind, t.lv)
      : "villa" + t.d + t.lv
    : "lot";
  const summary = pub
    ? cause(g, s) +
      " · " +
      reasons[s.source] +
      "。" +
      (s.total > 1 ? " 第 " + s.ordinal + " / " + s.total + " 栋" : "")
    : a.members.length +
      " 人同时购买 · " +
      a.members.map((i) => esc(g.players[i].name)).join("、");
  const text = pub
    ? s.source === "vacant_land_auction"
      ? "所有人都能出价，拍卖款归市里。如果没人出价，空地会继续待售。"
      : `原业主 ${esc(g.players[s.owner].name)}　估值 ${money(s.value)}<br>${s.source === "debt_purchase" ? "市里按估价的 " + s.pct + "% 收购，原业主已收到 " + money(s.base) + "。原业主不能出价，拍卖款归市里。" : s.seized ? "市里按估价的 " + s.pct + "% 把补偿款存入原业主的账户，金额为 " + money(s.base) + "。原业主可以竞拍，拍卖款归市里。" : "原业主不能出价。成交后，拍卖款全部存入原业主的银行账户。"}`
    : `你有 ${bidSeconds} 秒秘密出价，只能报一次。出价最高的人买下这块地，同价就抽签。超时算出底价，没买到的人会拿回全部预付款。`;
  html(
    "#intro",
    `${panorama(pub ? "auction" : "sealed")}<div class="paperKicker">${pub ? "公开拍卖" : "秘密报价"}　·　开场公告<span class="auctionClock">开拍倒计时 <b data-time="${pub ? s.next : a.end}"></b></span></div><h2>${title}</h2>${summary ? "<p>" + summary + "</p>" : ""}
 <div class="deed"><div class="lotPicture"><canvas data-art="${art}"></canvas></div><div><small>${districts[t.d]} · ${t.lv ? (t.big ? businessName(t) : levels[t.lv]) + " Lv." + t.lv : "地皮"}</small><h3>${t.name}</h3>底价 <b>${money(pub ? s.base : a.price)}</b></div></div>
 <p>${text}</p><strong>${label}</strong>${btn("知道了", "introAck", "ok full")}`,
  );
  if (!intro.open) intro.showModal();
  protect(intro);
}
import { degrees } from "./visits.js";
export function newspaper(g, p, archive = false) {
  const w = g.paper,
    r = p.weeklyIncome;
  if (!w || w.day !== r?.day) return "";
  return `<div class="paper">${panorama("weekly")}<div class="paperKicker">${cityFor(g).name}市　/　第 ${w.week} 周　·　第 ${w.day - tuning.week + 1}～${w.day} 天</div>
 <div class="aid"><b>学历补贴　+${money(r.education || 0)}</b><span>${degrees[r.degree || 0]} · 每级每周 100 元</span></div>
 ${r.subsidy ? `<div class="aid"><b>城市扶持补贴　+${money(r.subsidy)}</b><span>已发到你的现金账户 · 第 ${w.week}/${aid.weeks} 周${w.week === aid.weeks ? " · 普惠最后一周" : ""}</span></div>` : ""}
 ${
   w.support
     ? `<div class="aid"><b>现金扶持　${esc(g.players[w.support.receiver].name)} +${money(w.support.cash)}</b><span>${r.grant ? "已发到你的现金账户" : "已到账"}</span></div>
 <div class="aid"><b>减租扶持　${w.support.count ? esc(g.players[w.support.tenant].name) + " · 减租券 ×" + w.support.count : "本周未发券"}</b><span>${r.vouchers ? "已放入你的道具栏" : ""}</span></div>`
     : ""
 }
 ${w.policy ? `<div class="aid">新周政策 · ${esc(w.policy)}</div>` : ""}<h3>本周关注</h3>${w.stories.map((s) => "<p>" + esc(s) + "</p>").join("")}
 <div class="figures"><div>工厂分红已存入银行<strong>+${money(r.dividend || 0)}</strong></div><div>利息已存入银行<strong>+${money(r.interest || 0)}</strong></div></div>
 ${archive && w.featured != null && !g.over ? btn("查看这家工厂", "firm:" + w.featured, "full") : ""}${r.detail.map((s) => "<p>" + esc(s) + "</p>").join("")}</div>`;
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
function flash(title, sub, duration, delay = 0, dawn = false) {
  schedule(() => {
    if (intro.open || document.body.classList.contains("selling")) return;
    banner.classList.toggle("dawn", dawn);
    banner.innerHTML = `<strong>${esc(title)}</strong><small>${esc(sub)}</small>`;
    banner.style.setProperty("--duration", duration + "ms");
    banner.hidden = false;
    schedule(() => (banner.hidden = true), duration);
  }, delay);
}
let paperKey = "";
export const readWeek = () => lastPaper;
export function dayChange(g, p, reset, delay, room, read = 0) {
  const day = g.round;
  if (reset) {
    clearDay();
    intro.close();
    lastIntro = "";
    pendingPaper = 0;
    paperKey = room ? "report/" + room + "/" + p.id : "";
    lastPaper = paperKey ? Number(sessionStorage.getItem(paperKey)) : read;
    if (day === 1 && paperKey) {
      lastPaper = 0;
      sessionStorage.removeItem(paperKey);
    }
  } else {
    if (day > lastDay) {
      clearDay();
      turnSound("day");
      const bar = $("#bar");
      $("#dayNumber").dataset.previous = String(lastDay).padStart(2, "0");
      // A very fast second day may interrupt the previous animation.
      void bar.offsetWidth;
      bar.classList.add("newDay");
      schedule(() => $("#bar").classList.remove("newDay"), 1400);
      flash("第 " + day + " 天", "新的一天", 1500, 0, true);
      if (p.hotelDay === day)
        flash(
          "今天住店，不能掷骰",
          "今天可以收租、炒股和使用非移动道具",
          2300,
          1560,
        );
      else if (p.released?.day === day)
        flash(
          {
            hospital: "已出院",
            police: "已解除拘留",
            hotel: "退房 · 恢复行动",
          }[p.released.type],
          "今天从门口出发，可以掷骰了",
          1600,
          1560,
        );
      else if (p.hotelDay === day - 1)
        flash("住宿结束 · 恢复行动", "可以正常掷骰了", 1600, 1560);
    }
    if (
      p.hotelDay !== hotel &&
      p.hotelDay === day + 1 &&
      p.serviceNotice?.day !== day
    ) {
      flash(
        "入住大酒店 · 明天无法移动",
        (g.board[p.hotelSite]?.name ?? "大酒店") +
          " · 第 " +
          p.hotelDay +
          " 天住店，不能掷骰",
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
