import { protect, release, continueHint } from "./notices.js";
import { fateArt, drawReaction } from "./event-art.js";
import { valueOfLot } from "./auction.js";

const box = document.querySelector("#bulletin");
let pending = [],
  seen = new Set(),
  active = null,
  task,
  storage = "";
export function resetCards(g, p, room) {
  clearTimeout(task);
  hideCard();
  active = null;
  pending = [];
  storage = room ? "bay-read/" + room + "/" + p.id : "";
  if (g.round === 1 && storage && !p.fate && !g.headlines)
    sessionStorage.removeItem(storage);
  seen = new Set(
    storage ? JSON.parse(sessionStorage.getItem(storage) || "[]") : [],
  );
}
function remember(key) {
  seen.add(key);
  if (seen.size > 80) seen.delete(seen.values().next().value);
  if (storage) sessionStorage.setItem(storage, JSON.stringify([...seen]));
}
function hideCard() {
  release(box);
  if (box.open) box.close();
  if (box.matches(":popover-open")) box.hidePopover();
}
function closeCard() {
  if (!active) return;
  active = null;
  hideCard();
  pump();
}
box.onclick = (e) => {
  e.stopPropagation();
  closeCard();
};
box.oncancel = (e) => {
  e.preventDefault();
  closeCard();
};
function pump() {
  clearTimeout(task);
  if (!active && !pending.length) return;
  if (document.hidden) return;
  const pause = document.querySelector(
    "dialog[open]:not(#bulletin,[data-page=result]),#publicSale:not([hidden]),#offer:not([hidden]),#noticeDay:not([hidden])",
  );
  if (pause) {
    if (active) {
      active = null;
      hideCard();
    }
    if (pending.length) task = setTimeout(pump, 180);
    return;
  }
  if (!active) {
    active = pending.shift();
    active.at = performance.now();
    if (active.personal) box.removeAttribute("popover");
    box.className = "tone" + active.tone;
    box.innerHTML = active.html;
    const c = box.querySelector("canvas");
    if (c) drawReaction(c, active.role, active.tone);
    if (active.personal) box.showModal();
    else {
      box.popover = "manual";
      box.showPopover();
    }
    box.scrollTop = 0;
    protect(box);
    remember(active.key);
  }
  if (performance.now() - active.at >= active.duration) return closeCard();
  task = setTimeout(pump, 160);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearTimeout(task);
    if (active) active.hiddenAt = performance.now();
    return;
  }
  if (active?.hiddenAt) {
    active.at += performance.now() - active.hiddenAt;
    delete active.hiddenAt;
  }
  pump();
});
function push(row) {
  if (
    !seen.has(row.key) &&
    active?.key !== row.key &&
    !pending.some((a) => a.key === row.key)
  )
    pending.push(row);
}
function label(c) {
  return c.player
    ? "海湾快讯 · 第 " + c.day + " 天 · " + c.player
    : c.part
      ? "晴港连载 · " + c.part + " / 3"
      : "命运 · " +
        ["常见", "稀有", "罕见"][c.tier ?? 0] +
        " · " +
        ["幸运", "厄运", "普通"][c.tone];
}
export function announce(g, p, esc) {
  const messages = [...(p.warnings || [])];
  if (p.swapNotice?.day === g.round) messages.push(p.swapNotice.result);
  for (const c of [
    ...(g.headlines || []).filter(
      (n) => n.day === g.round - 1 || (g.over && n.day === g.round),
    ),
    ...(p.journal || []).filter((c) => c.day === g.round).reverse(),
  ]) {
    const html =
      fateArt(c) +
      "<small>" +
      esc(label(c)) +
      "</small><b>" +
      esc(c.title) +
      "</b>" +
      (c.previous
        ? '<p class="previous">前情 · ' + esc(c.previous) + "</p>"
        : "") +
      "<p>" +
      esc(c.body) +
      "</p>" +
      (c.result ? "<strong>" + esc(c.result) + "</strong>" : "") +
      (c.player ? '<button aria-label="关闭事件">×</button>' : continueHint);
    push({
      key: c.key,
      personal: !c.player,
      html,
      tone: c.tone,
      role: c.role ?? p.role,
      duration: c.player ? 5000 : 6000,
    });
  }
  for (const [group, rows, personal] of [
    ["city", g.announcements, false],
    ["self", messages, true],
  ]) {
    if (rows.length)
      push({
        key: group + "/" + g.round + "/" + rows.join("|"),
        personal,
        html:
          "<b>海湾动态</b>" +
          rows.map(esc).join("<br>") +
          (personal
            ? continueHint
            : '<button aria-label="关闭事件">×</button>'),
        tone: 0,
        duration: 4200,
      });
  }
  // Let synchronous landing decisions open first.
  if (!active && pending.length) {
    clearTimeout(task);
    task = setTimeout(pump, 0);
  }
}
export function archive(g, p, esc) {
  const rows = [...(p.journal || []), ...(g.headlines || [])].sort(
    (a, b) => b.day - a.day,
  );
  return rows.length
    ? '<details class="journal"><summary>晴港故事 · ' +
        rows.length +
        " 条</summary>" +
        rows
          .map(
            (c) =>
              "<p><b>第 " +
              c.day +
              " 天 · " +
              esc(c.title) +
              (c.part ? " · " + c.part + "/3" : "") +
              "</b><br>" +
              esc(c.body) +
              "<br><strong>" +
              esc(c.result || "") +
              "</strong></p>",
          )
          .join("") +
        "</details>"
    : "";
}
let lastChips;
export function eventBar(g, p, esc) {
  const bar = document.querySelector("#eventBar"),
    swap = document.querySelector("#proposal"),
    s = g.swap;
  const chips = [];
  function chip(title, start, end, details) {
    const left =
      g.round < start ? "明日开始" : "余 " + (end - g.round + 1) + " 天";
    chips.push(
      `<span tabindex="0">${esc(title)} · ${left}<em>第 ${start}～${end} 天<br>${esc(details)}</em></span>`,
    );
  }
  const policy = g.policy;
  if (policy) {
    const kind = { build: "建设费", shop: "商业费", rent: "租金" }[policy.type];
    chip(
      policy.name +
        " · " +
        kind +
        (policy.pct > 0 ? " +" : " ") +
        policy.pct +
        "%",
      g.policyDay,
      policy.end,
      policy.label,
    );
  }
  if (g.relay)
    chip(
      g.relay.visits.length ? "灯塔接力 · 等待搭档" : "灯塔接力",
      g.relay.start,
      g.relay.end,
      "两名玩家分别停在不同城区住宅，全员各得一张普通道具。",
    );
  if (p.postcard >= g.round)
    chip(
      "公园盖章 +350",
      p.postcard - 4,
      p.postcard,
      "停在公园额外获得 350 现金，限一次。",
    );
  const content = g.sale
    ? ""
    : chips.slice(0, 2).join("") +
      (chips.length > 2
        ? `<div tabindex="0">另有 ${chips.length - 2} 项<section>${chips.slice(2).join("")}</section></div>`
        : "");
  if (lastChips !== content) {
    lastChips = content;
    bar.innerHTML = content;
  }
  swap.hidden = !s?.ids.includes(p.id) || g.sale || p.ready;
  if (swap.hidden) return;
  const lots = s.sites.map((i) => g.board[i]);
  const summaries = lots.map((t, i) => {
    const count = (a) =>
      g.board.filter((x) => x.owner === t.owner && x.street === a.street)
        .length;
    return (
      esc(g.players[t.owner].name) +
      " · " +
      t.name +
      " Lv." +
      t.lv +
      " · ¥" +
      valueOfLot(t) +
      "<br>原街 " +
      count(t) +
      "→" +
      (count(t) - 1) +
      " · 新街 " +
      count(lots[1 - i]) +
      "→" +
      (count(lots[1 - i]) + 1)
    );
  });
  swap.innerHTML =
    "<b>地产互换 · 不补差价</b> <small data-time='" +
    s.end +
    "'></small><p>" +
    summaries.join("</p><p>") +
    "</p>" +
    (s.voted || s.votes?.[s.ids.indexOf(p.id)] != null
      ? "已答复，等待结果"
      : [1, 0]
          .map(
            (n) =>
              '<button data-cmd="swap:' +
              n +
              '" data-offer="' +
              s.end +
              '">' +
              (n ? "同意互换" : "保留原地") +
              "</button>",
          )
          .join(" "));
}
