import { fateArt, drawReaction } from "./event-art.js";
import { pictogram, rarityNames } from "./icons.js";
import { deck, movement, shopPrices } from "./deck.js";
import { available, targets } from "./actions.js";
import { tiles, businesses, districts } from "./city.js";
import { spendable } from "./economy.js";

export function inventory(g, p) {
  const owned = deck.filter((c) => p.cards[c.index]);
  return `<div class="bagline">每天可用一张移动牌和一张主动牌，点击图标查看用法。</div>
 <div class="itemGrid">${owned.map((c) => `<button data-card="${c.index}" data-cmd="detail:${c.index}" class="itemSlot rarity${c.tier}" title="${c.name}" aria-label="${c.name} × ${p.cards[c.index]}">${pictogram(c.id)}<b>${p.cards[c.index]}</b></button>`).join("") || "<p>背包暂时为空，试试路上的礼盒和商城。</p>"}</div>`;
}
export function itemDetails(g, p, i, btn) {
  const c = deck[i],
    count = p.cards[i] || 0;
  const automatic =
    c.timing === "自动" ||
    c.id === "free_pass" ||
    ["building_coupon", "buy_coupon"].includes(c.id);
  const can = !automatic && available(g, p, c);
  const why = !count
    ? "已用完"
    : automatic
      ? c.id === "free_pass"
        ? "需付租时单独询问"
        : c.id.endsWith("_coupon") && c.id !== "consumption_coupon"
          ? "付款时可选用"
          : "满足条件时自动生效"
      : can
        ? "现在可使用"
        : p.ready || g.over
          ? "本轮行动已结束"
          : movement.includes(c.id)
            ? p.hotelDay === g.round
              ? "住宿期间无法移动"
              : p.roll
                ? "请在掷骰前使用"
                : p.turtle === g.round
                  ? "本日移动受限"
                  : c.id === "turn"
                    ? "还没有来路"
                    : "导航已经生效"
            : p.remaining
              ? "请先走完剩余步数"
              : p.active
                ? "今天已使用主动道具"
                : c.id === "emergency_withdrawal"
                  ? "没有可用存款"
                  : ["mine", "roadblock"].includes(c.id)
                    ? "此处已有障碍或全图已满"
                    : "目前没有可用目标";
  return `<div class="cardDetail rarity${c.tier}">${pictogram(c.id)}<div><b>${rarityNames[c.tier]} · 持有 ${count} 件</b><p>${c.timing}</p></div></div><p>${c.description}</p><div class="bagline">${why}</div><div class="pair">${btn("返回背包", "items")}${automatic ? "" : btn("使用", "pick:" + i, "ok", !can)}</div>`;
}
export function storefront(g, p, cash, btn) {
  return `<div class="storeHead"><b>可用现金 ¥ ${cash.toLocaleString("en-US")}</b><span>${p.remaining ? "途经 · 还剩 " + p.remaining + " 步" : "停留"}　每格一件 · 下次到访换货</span></div>
 <div class="shelf">${p.shelf
   .map(({ index, sold }, i) => {
     const c = deck[index],
       price = shopPrices[c.id],
       short = price - cash;
     return `<article class="shelfItem rarity${c.tier} ${sold ? "sold" : ""}">${pictogram(c.id)}<div><strong>${c.name}</strong> <small>${rarityNames[c.tier]} · 持有 ${p.cards[index] || 0}</small><p>${c.description}</p></div><div>${btn(sold ? "已售罄" : "购买 ¥" + price, "purchase:" + i, "gold", sold || short > 0)}${!sold && short > 0 ? `<small>还差 ¥${short}</small>` : ""}</div></article>`;
   })
   .join("")}</div>`;
}
export function selectCard(g, p, i, btn, site) {
  const c = deck[i],
    id = c.id;
  let content = "";
  const use = (label, k) => btn(label, "use:" + k, "full");
  const choices = targets(g, p, id) || [];
  if (id === "remote_dice")
    content =
      '<div class="faces">' +
      [1, 2, 3, 4, 5, 6].map((n) => btn(n + " 点", "dice:" + n)).join("") +
      "</div>";
  else if (id === "double_dice")
    content = btn("确认掷双骰", "dice:7", "ok full");
  else if (id === "emergency_withdrawal") {
    const max = spendable(g, p);
    content =
      "<label>可提取 " +
      max +
      ' 元<input type="number" min="1" max="' +
      max +
      '" step="1" id="withdraw" value="' +
      max +
      '"></label>' +
      btn("提取到现金", "withdrawNow", "full gold");
  } else if (id === "parity_dice")
    content = use("奇数 · 1 / 3 / 5", 1) + use("偶数 · 2 / 4 / 6", 0);
  else if (id === "remodel" && site != null) {
    content = businesses
      .map(([name], j) =>
        j === g.board[site].kind
          ? ""
          : use(g.board[site].name + " → " + name, site * 10 + j),
      )
      .join("");
  } else if (
    [
      "worker",
      "pickup",
      "remodel",
      "boom",
      "price_drop",
      "red_stock",
      "black_stock",
    ].includes(id)
  ) {
    content = choices
      .map((k) => {
        if (id === "remodel")
          return btn(
            g.board[k].name + " · " + businesses[g.board[k].kind][0],
            "site:" + k,
            "full",
          );
        if (id === "worker")
          return use(
            g.board[k].name +
              " · " +
              g.board[k].lv +
              " → " +
              (g.board[k].lv + 1) +
              " 级",
            k,
          );
        if (id === "pickup") return use(tiles[k].name + " · 礼盒", k);
        if (id.endsWith("_stock"))
          return use(g.stocks[k].name + " · ¥ " + g.stocks[k].price, k);
        const s = g.streets[k];
        return (
          btn(
            districts[s.d] + " · " + s.name,
            "street:" + k,
            "full" + (site === k ? " chosen" : ""),
          ) + (site === k ? use("确认选择 " + s.name, k) : "")
        );
      })
      .join("");
  } else content = use("确认使用", 0);
  return (
    "<p>" + c.description + "</p>" + content + btn("返回背包", "items", "full")
  );
}
let last = "",
  timer;
export function announce(g, p, esc) {
  const f = p.fate?.day === g.round ? p.fate : null;
  const messages = [...g.announcements, ...(p.warnings || [])];
  const key = f ? f.key : messages.length ? "money/" + g.round : "";
  if (!key) {
    last = "";
    return;
  }
  if (last === key) return;
  last = key;
  const el = document.querySelector("#bulletin");
  el.className = f ? "tone" + f.tone : "tone0";
  el.innerHTML = f
    ? fateArt(f) +
      "<small>命运 · " +
      ["常见", "稀有", "罕见"][f.tier] +
      " · " +
      ["幸运", "厄运", "普通"][f.tone] +
      "</small><b>" +
      f.name +
      "</b>" +
      esc(f.result)
    : "<b>" +
      (p.warnings?.length ? "企业周报与结算" : "全城均富公告") +
      "</b>" +
      messages.map(esc).join("<br>");
  if (f) drawReaction(el.querySelector("canvas"), p.role, f.tone);
  el.showPopover();
  clearTimeout(timer);
  timer = setTimeout(() => el.hidePopover(), f ? 3200 : 6000);
}
