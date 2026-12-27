import { deck, movement } from "./deck.js";
import { available, targets } from "./actions.js";
import { tiles, businesses, districts } from "./city.js";
import { reserve } from "./economy.js";
import { stages, tuning } from "./industry.js";

export function inventory(g, p, btn) {
  const items = deck.filter((c) => p.cards[c.index]);
  const book = deck.filter((c) => !p.cards[c.index]);
  const card = (c) => {
    const count = p.cards[c.index] || 0;
    const usable = available(g, p, c);
    const manual = ["building_coupon", "buy_coupon"].includes(c.id);
    const passive = c.timing === "自动" || c.id === "free_pass";
    const timing = passive
      ? c.timing
      : manual
        ? "付款时选择"
        : movement.includes(c.id)
          ? "掷骰前"
          : "静止时";
    const label = passive || manual ? timing : usable ? "使用" : "暂不可用";
    return (
      '<article data-card="' +
      c.index +
      '" class="item tier' +
      c.tier +
      '"><header><b><i>' +
      ["◆", "✦", "♛"][c.tier] +
      "</i> " +
      c.name +
      (count ? " × " + count : "") +
      "</b><small>" +
      ["常见", "稀有", "珍稀"][c.tier] +
      " · " +
      timing +
      "</small></header><p>" +
      c.description +
      "</p>" +
      (!count
        ? ""
        : c.id === "remote_dice"
          ? '<div class="faces">' +
            [1, 2, 3, 4, 5, 6]
              .map((i) => btn(i + " 点", "dice:" + i, "", !usable))
              .join("") +
            "</div>"
          : c.id === "double_dice"
            ? btn("双骰 × " + count, "dice:7", "ok", !usable)
            : btn(
                label,
                "pick:" + c.index,
                "ok",
                !usable || manual || passive,
              )) +
      "</article>"
    );
  };
  return (
    '<div class="bagline">每天可用一张移动牌和一张主动牌。自动道具与免租卡另计。</div>' +
    (items.length
      ? items.map(card).join("")
      : "<p>背包暂时为空，试试寻找路上的礼盒。</p>") +
    "<details><summary>未持有的道具 · " +
    book.length +
    "</summary>" +
    book.map(card).join("") +
    "</details>"
  );
}
export function selectCard(g, p, i, btn, site) {
  const c = deck[i],
    id = c.id;
  let content = "";
  const use = (label, k) => btn(label, "use:" + k, "full");
  const choices = targets(g, p, id) || [];
  if (id === "emergency_withdrawal") {
    const max = p.bank - reserve(g, p);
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
export function factoryInfo(f, day) {
  const w = f.weekly;
  return (
    '<p class="industry"><b>' +
    stages[f.stage] +
    "</b> · 基准规模 " +
    f.baseline.toFixed(1) +
    " · " +
    (f.inputCost > 0 ? "原料偏贵" : "原料平稳") +
    (f.stage
      ? "<br>连续亏损 " +
        f.losses +
        " 周 · 最早清算日 " +
        (f.warned + tuning.warningDays) +
        " · 可能恢复"
      : "") +
    "</p><p>第 " +
    (day + 6 - ((day - 1) % 7)) +
    " 天结算 · 每周分红并重估</p>" +
    (w
      ? "<p><b>第 " +
        w.day +
        " 天周报</b> · 日均利润 " +
        w.average +
        " · 每份分红 " +
        f.dividend +
        "<br>" +
        w.reason +
        " · 派息 " +
        w.percent +
        "%<br>" +
        w.headline +
        "</p>"
      : "<p>等待首份周报</p>")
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
    ? "<small>命运 · " +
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
  el.showPopover();
  clearTimeout(timer);
  timer = setTimeout(() => el.hidePopover(), f ? 3200 : 6000);
}
